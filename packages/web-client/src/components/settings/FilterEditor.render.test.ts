/**
 * Editing a standing filter in the shared chip editor (RFC 038 D6), driven
 * through the real component in a DOM over the live update / preview / apply
 * endpoints.
 *
 * The contract these tests pin: a predicate or action change patches the
 * predicate fields (so the server bumps `ruleChangedAt`) and offers a
 * re-back-apply carrying exactly the previewed predicate; a cosmetic rename
 * patches the name alone and offers nothing (RFC 034 Decision 3.2).
 */

import assert from "node:assert/strict";
import { afterEach, describe, it } from "node:test";
import type { RemitImapFilterResponse } from "@remit/api-http-client/types.gen.ts";
import { createElement } from "react";
import { createDomHarness, type DomHarness } from "../../test-support/dom";
import {
	type HttpCall,
	type HttpMock,
	httpError,
	mockFetch,
} from "../../test-support/http";
import { FilterEditor } from "./FilterEditor";

let harness: DomHarness | undefined;
let http: HttpMock | undefined;

afterEach(() => {
	harness?.close();
	harness = undefined;
	http?.restore();
	http = undefined;
});

const ACCOUNT_ID = "acc-1";

const FOLDERS = [
	{ id: "mbx-receipts", label: "Receipts", path: "INBOX/Receipts" },
	{ id: "mbx-archive", label: "Archive", path: "INBOX/Archive" },
];

const filterFixture = (
	overrides: Partial<RemitImapFilterResponse> = {},
): RemitImapFilterResponse => ({
	filterId: "f-1",
	accountConfigId: ACCOUNT_ID,
	name: "Receipts",
	scope: "Standing",
	state: "Active",
	disabledReason: "None",
	ruleChangedAt: 100,
	actionChangedAt: 100,
	matchOperator: "And",
	literalClauses: [{ field: "From", value: "receipts@stripe.com" }],
	actionLabelId: "None",
	actionMailboxId: "mbx-receipts",
	createdAt: 0,
	updatedAt: 0,
	priority: 0,
	stop: false,
	rule: { version: 1, test: { test: "allof", tests: [] } },
	...overrides,
});

type Responder = (call: HttpCall) => unknown;

/**
 * Fields whose presence in a patch bumps `ruleChangedAt` (RFC 034 Decision
 * 3.2, reader #266).
 */
const RULE_ASSERTION_FIELDS = [
	"matchOperator",
	"literalClauses",
	"actionLabelId",
	"actionMailboxId",
	"scope",
	"expiresAt",
];

/**
 * A backend that echoes the real update contract: the patch merges over the
 * stored filter, and `ruleChangedAt` advances only when the patch touches a
 * predicate or action field.
 */
const backend = (
	filter: RemitImapFilterResponse,
	previewCount = 8,
): Responder => {
	return (call) => {
		if (call.path.endsWith("/organize/preview")) {
			return {
				matchedCount: previewCount,
				messageIds: [],
				startPosition: "counted",
				nextPosition: "",
			};
		}
		if (call.path.endsWith("/filters/f-1") && call.method === "PATCH") {
			const body = call.body ?? {};
			const bumped = RULE_ASSERTION_FIELDS.some((field) => field in body);
			return {
				...filter,
				...body,
				ruleChangedAt: bumped ? filter.ruleChangedAt + 1 : filter.ruleChangedAt,
			};
		}
		if (call.path.endsWith("/organize") && call.method === "POST") {
			return { organizeJobId: "job-1", state: "Running" };
		}
		if (call.path.endsWith("/organize/job-1")) {
			return {
				organizeJobId: "job-1",
				state: "Complete",
				matchedCount: previewCount,
				appliedCount: previewCount,
				failedCount: 0,
			};
		}
		return {};
	};
};

const mount = (
	filter: RemitImapFilterResponse,
	responder?: Responder,
	onClose = () => {},
): DomHarness => {
	http = mockFetch(responder ?? backend(filter));
	harness = createDomHarness();
	harness.renderApp(
		createElement(FilterEditor, {
			accountId: ACCOUNT_ID,
			filter,
			folders: FOLDERS,
			labels: [],
			onClose,
		}),
	);
	return harness;
};

async function settlePreview(dom: DomHarness): Promise<void> {
	await dom.flush();
	await dom.wait(400);
	await dom.flush();
	await dom.flush();
}

const primaryButton = (dom: DomHarness, label: string): HTMLButtonElement =>
	dom.byText("button", label) as HTMLButtonElement;

const addClause = (dom: DomHarness, field: string, value: string): void => {
	dom.click(primaryButton(dom, "Add clause"));
	dom.select(dom.byLabel("Clause field"), field);
	dom.type(dom.byLabel("Clause value"), value);
	dom.click(primaryButton(dom, "Add"));
};

const expiry = (dom: DomHarness): HTMLInputElement => {
	const input = dom.query<HTMLInputElement>('input[type="date"]');
	assert.ok(input, "expected the expiry date");
	return input;
};

const patchCalls = (): HttpCall[] =>
	(http?.calls ?? []).filter(
		(call) => call.path.endsWith("/filters/f-1") && call.method === "PATCH",
	);

describe("FilterEditor — open, edit, save round trip", () => {
	it("loads the persisted rule into the editor", async () => {
		const dom = mount(filterFixture());
		await settlePreview(dom);
		assert.match(dom.text(), /receipts@stripe\.com/);
		assert.equal(
			(dom.byLabel("Rule name") as HTMLInputElement).value,
			"Receipts",
		);
		assert.match(dom.text(), /Save rule/);
	});

	it("patches only the predicate on a clause change, leaving the name untouched", async () => {
		const dom = mount(filterFixture());
		await settlePreview(dom);

		addClause(dom, "Subject", "invoice");
		await settlePreview(dom);

		dom.click(primaryButton(dom, "Save rule"));
		await dom.flush();

		const patch = patchCalls();
		assert.equal(patch.length, 1);
		assert.equal(patch[0].body?.matchOperator, "And");
		assert.equal(patch[0].body?.actionMailboxId, "mbx-receipts");
		assert.deepEqual(patch[0].body?.literalClauses, [
			{ field: "From", value: "receipts@stripe.com" },
			{ field: "Subject", value: "invoice" },
		]);
		// The name is untouched, so it never travels — the partial patch preserves it.
		assert.equal("name" in (patch[0].body ?? {}), false);
	});
});

describe("FilterEditor — cosmetic rename (RFC 034 Decision 3.2)", () => {
	it("patches the name alone, then closes without a word", async () => {
		let closed = false;
		const dom = mount(filterFixture(), undefined, () => {
			closed = true;
		});
		await settlePreview(dom);

		dom.type(dom.byLabel("Rule name"), "Invoices");
		dom.click(primaryButton(dom, "Save rule"));
		await dom.waitFor(() => closed);

		const patch = patchCalls();
		assert.equal(patch.length, 1);
		assert.deepEqual(patch[0].body, { name: "Invoices" });

		// No predicate field, so the server leaves ruleChangedAt alone — and the
		// editor never offers to move existing mail.
		assert.doesNotMatch(dom.text(), /Move existing mail/);
	});
});

describe("FilterEditor — rule change offers the re-back-apply", () => {
	it("offers a re-apply that carries exactly the previewed predicate", async () => {
		const dom = mount(filterFixture());
		await settlePreview(dom);

		addClause(dom, "Subject", "invoice");
		await settlePreview(dom);

		dom.click(primaryButton(dom, "Save rule"));
		// The rule changed, so the editor offers to move the mail already filed.
		await dom.waitFor(() => dom.text().includes("Move existing mail"));

		dom.click(primaryButton(dom, "Move existing mail"));
		await dom.flush();

		const previews = http?.to("/organize/preview") ?? [];
		const lastPreview = previews[previews.length - 1];
		const applied = (http?.calls ?? []).filter(
			(call) => call.path.endsWith("/organize") && call.method === "POST",
		);
		assert.equal(applied.length, 1);
		// Apply covers exactly the mail that the settled preview counted.
		const { body } = applied[0];
		assert.equal(body?.matchOperator, "And");
		assert.equal(body?.actionMailboxId, "mbx-receipts");
		assert.deepEqual(body?.literalClauses, [
			{ field: "From", value: "receipts@stripe.com" },
			{ field: "Subject", value: "invoice" },
		]);
		assert.deepEqual(body, { ...lastPreview.body, startPosition: "counted" });
	});
});

/** Saves a changed rule, with `/organize` answered by `organize`. */
const saveChange = async (
	organize: Responder,
	previewCount?: number,
	onClose?: () => void,
): Promise<DomHarness> => {
	const respond = backend(filterFixture(), previewCount);
	const dom = mount(
		filterFixture(),
		(call) =>
			call.path.includes("/organize") && !call.path.endsWith("/preview")
				? organize(call)
				: respond(call),
		onClose,
	);
	await settlePreview(dom);
	addClause(dom, "Subject", "invoice");
	await settlePreview(dom);
	dom.click(primaryButton(dom, "Save rule"));
	return dom;
};

const moveExisting = async (organize: Responder): Promise<DomHarness> => {
	const dom = await saveChange(organize);
	await dom.waitFor(() => dom.text().includes("Move existing mail"));
	dom.click(primaryButton(dom, "Move existing mail"));
	return dom;
};

const passes = (): HttpCall[] =>
	(http?.to("/organize") ?? []).filter(({ method }) => method === "POST");

describe("FilterEditor — what became of the move of existing mail", () => {
	it("says that nothing has moved when the count failed, and offers the move", async () => {
		const respond = backend(filterFixture());
		const dom = mount(filterFixture(), (call) =>
			call.path.endsWith("/organize/preview")
				? httpError(500, "boom")
				: respond(call),
		);
		await settlePreview(dom);
		addClause(dom, "Subject", "invoice");
		await settlePreview(dom);
		dom.click(primaryButton(dom, "Save rule"));
		await dom.waitFor(() => dom.text().includes("Move existing mail"));
		assert.match(
			dom.text(),
			/couldn't count the mail already in your mailbox, so none of it has moved/,
		);
	});

	it("says that a refused move didn't start, and why, and starts it on Try again", async () => {
		let refuses = true;
		const dom = await moveExisting(() =>
			refuses
				? httpError(409, "Another move is still running.")
				: { organizeJobId: "job-1", state: "Running" },
		);
		await dom.waitFor(() => dom.text().includes("the move didn't start"));
		assert.match(dom.text(), /Rule saved/);
		assert.match(dom.text(), /Another move is still running\./);
		assert.match(dom.text(), /The mail you already have is where it was/);
		assert.doesNotMatch(dom.text(), /Move existing mail/);

		refuses = false;
		dom.click(primaryButton(dom, "Try again"));
		await dom.waitFor(() => dom.text().includes("Moving existing mail"));
		assert.equal(passes().length, 2);
	});

	it("isn't sure about a move whose answer is lost", async () => {
		const dom = await moveExisting(() => {
			throw new TypeError("Failed to fetch");
		});
		await dom.waitFor(() =>
			dom.text().includes("Remit isn't sure the move started"),
		);
		assert.doesNotMatch(
			dom.text(),
			/didn't start|is where it was|Failed to fetch/,
		);
		assert.ok(primaryButton(dom, "Try again"));
	});

	it("offers a move that failed halfway again", async () => {
		const dom = await moveExisting(() => ({
			organizeJobId: "job-1",
			state: "Failed",
			matchedCount: 8,
			appliedCount: 3,
			failedCount: 0,
		}));
		await dom.waitFor(() => dom.text().includes("Move failed"));
		assert.match(dom.text(), /3 of 8 moved\./);
		assert.doesNotMatch(dom.text(), /Please try again/);
		dom.click(primaryButton(dom, "Try again"));
		await dom.waitFor(() => passes().length === 2);
	});

	it("gives the reason when some mail stayed put, and offers it again", async () => {
		const dom = await moveExisting(() => ({
			organizeJobId: "job-1",
			state: "Complete",
			matchedCount: 1284,
			appliedCount: 1200,
			failedCount: 84,
			errorMessage: "The mail server closed the connection.",
		}));
		await dom.waitFor(() => dom.text().includes("Some mail stayed put"));
		assert.match(dom.text(), /1,200 of 1,284 moved · 84 failed\./);
		assert.match(dom.text(), /The mail server closed the connection\./);
		dom.click(primaryButton(dom, "Try again"));
		await dom.waitFor(() => passes().length === 2);
	});

	it("says that it can't read how far the move is, and looks again", async () => {
		let isReadable = false;
		const dom = await moveExisting(({ method }) => {
			if (method === "POST")
				return { organizeJobId: "job-1", state: "Running" };
			return isReadable
				? {
						organizeJobId: "job-1",
						state: "Running",
						matchedCount: 8,
						appliedCount: 3,
						failedCount: 0,
					}
				: httpError(503);
		});
		await dom.waitFor(() => dom.text().includes("its progress over"));
		assert.match(dom.text(), /Rule saved/);
		isReadable = true;
		dom.click(primaryButton(dom, "Check again"));
		await dom.waitFor(() => dom.text().includes("Moving existing mail"));
		assert.equal(passes().length, 1);
	});

	it("isn't sure about the rest when the answer to Try again is lost", async () => {
		const dom = await moveExisting(({ method }) => {
			if (method === "POST" && passes().length > 1)
				throw new TypeError("Failed to fetch");
			return {
				organizeJobId: "job-1",
				state: "Failed",
				matchedCount: 1000,
				appliedCount: 500,
				failedCount: 0,
			};
		});
		await dom.waitFor(() => dom.text().includes("Move failed"));
		dom.click(primaryButton(dom, "Try again"));
		await dom.waitFor(() =>
			dom.text().includes("Remit isn't sure about the rest"),
		);
		assert.match(dom.text(), /500 of 1,000 moved/);
		assert.doesNotMatch(dom.text(), /Couldn't/);
	});

	it("offers no move when nothing matches", async () => {
		let closed = false;
		const dom = await saveChange(
			() => ({}),
			0,
			() => {
				closed = true;
			},
		);
		await dom.waitFor(() => closed);
		assert.equal(patchCalls().length, 1);
		assert.doesNotMatch(dom.text(), /Move existing mail|No mail matches yet —/);
	});
});

it("offers no move for a rule on words, which the move can't read", async () => {
	let closed = false;
	const filter = filterFixture();
	const dom = mount(filter, undefined, () => {
		closed = true;
	});
	await settlePreview(dom);
	addClause(dom, "Has the words", "invoice");
	await settlePreview(dom);
	dom.click(primaryButton(dom, "Save rule"));
	await dom.waitFor(() => closed);
	assert.equal(patchCalls().length, 1);
	assert.doesNotMatch(dom.text(), /Move existing mail/);
});

describe("FilterEditor — scope and expiry are editable (reader #266)", () => {
	it("keeps the scope toggle and date input live, minus the once option", async () => {
		const dom = mount(
			filterFixture({
				scope: "Temporary",
				expiresAt: "2027-09-01T23:59:59+00:00",
			}),
		);
		await settlePreview(dom);

		assert.ok(dom.byText('[role="tab"]', "Until a date"));
		assert.ok(expiry(dom));
		assert.doesNotMatch(dom.text(), /Just once/);

		// The name stays editable too.
		assert.ok(dom.byLabel("Rule name"));
	});

	it("moves a standing filter to until-a-date, patches scope and expiresAt, and offers the re-apply", async () => {
		const dom = mount(filterFixture());
		await settlePreview(dom);

		dom.click(dom.byText('[role="tab"]', "Until a date"));
		dom.type(expiry(dom), "2027-09-01");
		await dom.flush();

		dom.click(primaryButton(dom, "Save until then"));
		// A scope/expiry change is a rule reassertion too — it offers the
		// re-apply exactly like a predicate/action change does.
		await dom.waitFor(() => dom.text().includes("Move existing mail"));

		const patch = patchCalls();
		assert.equal(patch.length, 1);
		assert.equal(patch[0].body?.scope, "Temporary");
		assert.match(String(patch[0].body?.expiresAt ?? ""), /^2027-09-01T/);
		// The predicate/action and the name are untouched, so neither travels.
		assert.equal("matchOperator" in (patch[0].body ?? {}), false);
		assert.equal("name" in (patch[0].body ?? {}), false);
	});

	it("moves an until-a-date filter back to standing and clears the expiry", async () => {
		const dom = mount(
			filterFixture({
				scope: "Temporary",
				expiresAt: "2027-09-01T23:59:59+00:00",
			}),
		);
		await settlePreview(dom);

		dom.click(dom.byText('[role="tab"]', "Keep doing this"));
		await dom.flush();

		dom.click(primaryButton(dom, "Save rule"));
		await dom.flush();

		const patch = patchCalls();
		assert.equal(patch.length, 1);
		assert.equal(patch[0].body?.scope, "Standing");
		assert.equal("expiresAt" in (patch[0].body ?? {}), false);
	});
});
