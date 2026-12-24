/**
 * A run outlives the selection it came from (#521). The run screen tells the
 * user "This keeps running if you close the wizard", and closing the wizard
 * drops the escalated selection on the way out — so leaving the selection and
 * ending the run have to be two things.
 *
 * These mount the real hook against the real fetch seam and count the batches
 * that actually left, so what is pinned is the run's own lifetime rather than
 * the wording of whichever screen started it. Every run is parked on a request
 * the server is holding before the test acts on it: that is where leaving the
 * selection and stopping the run tell each other apart.
 */

import assert from "node:assert/strict";
import { afterEach, beforeEach, describe, it } from "node:test";
import { act, createElement } from "react";
import { NetworkError } from "../lib/network-error";
import { canUpdate } from "../lib/pwa-update";
import { ranOutcome } from "../test-support/bulk-run";
import { createDomHarness, type DomHarness } from "../test-support/dom";
import {
	type EscalationSearchQuery,
	type UseEscalatedActionsResult,
	useEscalatedActions,
} from "./useEscalatedActions";

const INBOX = "mbx-inbox";
const PAGE_SIZE = 100;
/** Three full pages and a short one — page boundaries to park a run at. */
const TOTAL = PAGE_SIZE * 3 + 12;

let harness: DomHarness | undefined;
let server: MailServer | undefined;

interface MailServer {
	/** Every message id a delete call carried, in the order they were sent. */
	deleted: () => string[];
	/** Requests queued at the boundary rather than answered. */
	held: () => number;
	/** Requests the client cancelled while they were held. */
	aborted: () => number;
	/** Hold the search too, so a stop can be pressed while it is read. */
	holdSearch: () => void;
	/** Answer everything held, and hold what comes next. */
	answerHeld: () => void;
	/** Answer everything held, and stop holding. */
	release: () => void;
	restore: () => void;
}

/**
 * A search that pages `TOTAL` ids, keyed by the query, so a run started on one
 * search is distinguishable from a run that followed the list onto a later one.
 */
const searchPage = (url: URL): unknown => {
	const query = url.searchParams.get("query") ?? "";
	const served = Number(url.searchParams.get("continuationToken") ?? "0");
	const size = Math.min(PAGE_SIZE, Math.max(TOTAL - served, 0));
	return {
		items: Array.from({ length: size }, (_, i) => ({
			messageId: `${query}-${served + i}`,
		})),
		continuationToken:
			served + size < TOTAL ? String(served + size) : undefined,
	};
};

/**
 * Answers the search and the bulk delete, holding every delete after the first
 * so a run can be caught mid-flight with real progress behind it. A held
 * request honours its own abort signal, the way the platform's `fetch` does —
 * that is the difference a stop is now supposed to make (#113).
 */
const startMailServer = (): MailServer => {
	const original = globalThis.fetch;
	const deleted: string[] = [];
	let waiting: Array<() => void> = [];
	let holding = true;
	let holdingSearch = false;
	let served = 0;
	let cancelled = 0;

	const hold = (signal: AbortSignal | undefined): Promise<void> =>
		new Promise<void>((resolve, reject) => {
			const fail = () => {
				cancelled += 1;
				waiting = waiting.filter((held) => held !== resolve);
				reject(signal?.reason);
			};
			if (signal?.aborted) {
				fail();
				return;
			}
			signal?.addEventListener("abort", fail, { once: true });
			waiting.push(resolve);
		});

	globalThis.fetch = (async (input: RequestInfo | URL): Promise<Response> => {
		const request = input instanceof Request ? input : undefined;
		const raw = request ? await request.clone().text() : undefined;
		const url = new URL(request ? request.url : String(input), "http://x");

		if (url.pathname.endsWith("/threads/search")) {
			if (holdingSearch) await hold(request?.signal);
			return Response.json(searchPage(url));
		}

		const body = raw
			? (JSON.parse(raw) as { messageIds: string[] })
			: undefined;
		served += 1;
		if (holding && served > 1) {
			await hold(request?.signal);
		}
		deleted.push(...(body?.messageIds ?? []));
		return Response.json({ successCount: 0, failureCount: 0 });
	}) as typeof globalThis.fetch;

	const answerHeld = () => {
		const queued = waiting;
		waiting = [];
		for (const resolve of queued) resolve();
	};

	return {
		deleted: () => deleted,
		held: () => waiting.length,
		aborted: () => cancelled,
		holdSearch: () => {
			holdingSearch = true;
		},
		answerHeld,
		release: () => {
			holding = false;
			holdingSearch = false;
			answerHeld();
		},
		restore: () => {
			globalThis.fetch = original;
		},
	};
};

const mountEscalation = (
	initialQuery: EscalationSearchQuery,
): {
	hook: () => UseEscalatedActionsResult;
	setQuery: (next: EscalationSearchQuery) => void;
} => {
	let value: UseEscalatedActionsResult | undefined;
	const Probe = ({ search }: { search: EscalationSearchQuery }) => {
		value = useEscalatedActions({
			mailboxId: INBOX,
			enabled: true,
			predicateKey: JSON.stringify(search),
			searchQuery: search,
		});
		return null;
	};
	harness = createDomHarness();
	harness.renderApp(createElement(Probe, { search: initialQuery }));
	return {
		hook: () => {
			if (!value) throw new Error("hook did not render");
			return value;
		},
		setQuery: (next) => {
			harness?.renderApp(createElement(Probe, { search: next }));
		},
	};
};

/** A press: the state it sets belongs to the same commit React would batch. */
const press = <T>(action: () => T): T => {
	let result: T | undefined;
	act(() => {
		result = action();
	});
	return result as T;
};

/** Enough turns for a sequential page-and-apply run to reach its end. */
const settle = async (): Promise<void> => {
	if (!harness) throw new Error("nothing mounted");
	for (let round = 0; round < 40; round += 1) await harness.flush();
};

/** Park the run at the page boundary the second batch is waiting on. */
const parkAtBoundary = async (): Promise<void> => {
	if (!harness || !server) throw new Error("nothing mounted");
	for (let round = 0; round < 20; round += 1) {
		if (server.held() > 0) return;
		await harness.flush();
	}
	throw new Error("the run never reached a page boundary");
};

const selectedIds = ({ phase }: UseEscalatedActionsResult): string[] =>
	phase.kind === "escalated" ? phase.messages.map(({ id }) => id) : [];

const deleteSelected = (hook: () => UseEscalatedActionsResult) =>
	press(() => hook().runAction({ kind: "delete" }, selectedIds(hook())));

const escalateTo = async (
	hook: () => UseEscalatedActionsResult,
): Promise<void> => {
	press(() => hook().escalate());
	await settle();
	assert.equal(selectedIds(hook()).length, TOTAL);
};

beforeEach(() => {
	server = startMailServer();
});

afterEach(() => {
	harness?.close();
	harness = undefined;
	server?.release();
	server?.restore();
	server = undefined;
});

describe("an escalated run the user walks away from", () => {
	it("keeps paging after the selection it came from is dropped", async () => {
		const { hook } = mountEscalation({ query: "npm" });
		await escalateTo(hook);

		const run = deleteSelected(hook);
		await parkAtBoundary();
		// What closing the wizard does on the way out: the list drops the escalated
		// selection. The run is not the selection.
		press(() => hook().clear());
		assert.equal(canUpdate(), false, "an app update would end the run");
		press(() => server?.release());
		await settle();
		const outcome = ranOutcome(await run);

		assert.equal(canUpdate(), true);
		assert.equal(outcome.cancelled, false);
		assert.equal(outcome.done, TOTAL);
		assert.equal(server?.deleted().length, TOTAL);
	});

	it("keeps to the search it was started from when the list moves on", async () => {
		const { hook, setQuery } = mountEscalation({ query: "npm" });
		await escalateTo(hook);

		const run = deleteSelected(hook);
		await parkAtBoundary();
		setQuery({ query: "invoices" });
		press(() => server?.release());
		await settle();
		const outcome = ranOutcome(await run);

		assert.equal(outcome.done, TOTAL);
		assert.deepEqual(
			(server?.deleted() ?? []).filter((id) => !id.startsWith("npm-")),
			[],
			"the run followed the query typed after it started",
		);
	});

	it("returns the phase to idle only once the run it owns has ended", async () => {
		const { hook } = mountEscalation({ query: "npm" });
		await escalateTo(hook);

		const run = deleteSelected(hook);
		await parkAtBoundary();
		press(() => hook().clear());
		assert.equal(hook().isRunning, true);

		press(() => server?.release());
		await settle();
		await run;

		assert.deepEqual(hook().phase, { kind: "idle" });
		assert.equal(hook().isRunning, false);
	});
});

// Regression for #113: a stop used to be read only between pages, so the delete
// already on the wire ran to completion and its whole page — up to a hundred
// messages — was deleted after the press.
describe("stopping a run with a delete already on the wire", () => {
	it("cancels that delete and sends nothing more", async () => {
		const { hook } = mountEscalation({ query: "npm" });
		await escalateTo(hook);

		const run = deleteSelected(hook);
		await parkAtBoundary();
		const sentBeforeStop = server?.deleted().length ?? 0;
		press(() => hook().stop());
		press(() => server?.release());
		await settle();
		const outcome = ranOutcome(await run);

		assert.equal(server?.aborted(), 1, "the delete in flight was cancelled");
		assert.equal(
			server?.deleted().length,
			sentBeforeStop,
			"no further ids reached the server",
		);
		assert.equal(outcome.cancelled, true);
		assert.equal(
			outcome.error,
			undefined,
			"a stop the user pressed is not a failure to report",
		);
		assert.equal(outcome.done, sentBeforeStop);
	});

	it("cancels a count in flight without raising an error", async () => {
		server?.holdSearch();
		const { hook } = mountEscalation({ query: "npm" });

		press(() => hook().escalate());
		await parkAtBoundary();
		press(() => hook().stop());
		press(() => server?.release());
		await settle();

		assert.equal(server?.aborted(), 1);
		assert.deepEqual(hook().phase, { kind: "idle" });
		assert.equal(
			harness?.text().includes("Couldn't count matching messages"),
			false,
		);
	});
});

describe("stopping the run, which is a different press", () => {
	it("ends it at the next page boundary and says what it reached", async () => {
		const { hook } = mountEscalation({ query: "npm" });
		await escalateTo(hook);

		const run = deleteSelected(hook);
		await parkAtBoundary();
		press(() => hook().stop());
		press(() => server?.release());
		await settle();
		const outcome = ranOutcome(await run);

		assert.equal(outcome.cancelled, true);
		assert.ok(outcome.done > 0, "the batches already sent still count");
		assert.ok(outcome.done < TOTAL, "the run carried on past the stop");
		assert.equal(server?.deleted().length, outcome.done);
	});
});

describe("counting a whole search", () => {
	it("says how many it has found while it reads on", async () => {
		server?.holdSearch();
		const { hook } = mountEscalation({ query: "npm" });
		press(() => hook().escalate());
		assert.deepEqual(hook().phase, { kind: "counting", found: 0 });
		await parkAtBoundary();
		press(() => server?.answerHeld());
		await parkAtBoundary();
		assert.deepEqual(hook().phase, { kind: "counting", found: PAGE_SIZE });
		press(() => server?.release());
		await settle();
		assert.equal(selectedIds(hook()).length, TOTAL);
	});
});

it("says that a count got no answer, and what to do", async () => {
	const { hook } = mountEscalation({ query: "npm" });
	globalThis.fetch = async () => {
		throw new NetworkError(new TypeError("Failed to fetch"));
	};
	press(() => hook().escalate());
	await settle();
	assert.deepEqual(hook().phase, { kind: "idle" });
	assert.match(
		harness?.text() ?? "",
		/Couldn't count matching messagesRemit got no answer\. Try again\./,
	);
});

it("stops reading a search once its list has gone", async () => {
	server?.holdSearch();
	const { hook } = mountEscalation({ query: "npm" });
	press(() => hook().escalate());
	await parkAtBoundary();
	harness?.renderApp(createElement("div", null, "somewhere else"));
	assert.equal(server?.aborted(), 1);
	press(() => server?.release());
	await settle();
	assert.equal(server?.held(), 0);
	assert.doesNotMatch(harness?.text() ?? "", /Couldn't count/);
});

describe("clearing an escalated selection with nothing running", () => {
	it("drops it back to bounded", async () => {
		const { hook } = mountEscalation({ query: "npm" });
		await escalateTo(hook);

		press(() => hook().clear());
		await settle();

		assert.deepEqual(hook().phase, { kind: "idle" });
	});
});
