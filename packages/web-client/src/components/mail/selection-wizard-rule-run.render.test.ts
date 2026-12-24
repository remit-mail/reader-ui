import "../../test-support/client-router";
import assert from "node:assert/strict";
import { afterEach, it } from "node:test";
import {
	createMemoryHistory,
	createRootRoute,
	createRoute,
	createRouter,
	Outlet,
	RouterProvider,
} from "@tanstack/react-router";
import { createElement } from "react";
import { createDomHarness, type DomHarness } from "../../test-support/dom";
import {
	makeAccount,
	makeMailbox,
	makeSidebar,
} from "../../test-support/fixtures";
import {
	type HttpCall,
	type HttpMock,
	httpError,
	mockFetch,
} from "../../test-support/http";
import { SelectionWizardHost } from "./SelectionWizardHost";

const isPost = ({ method }: HttpCall) => method === "POST";

let dom: DomHarness | undefined;
let http: HttpMock | undefined;
afterEach(() => {
	dom?.close();
	http?.restore();
});

/** Saves a rule from one email in the inbox and one in Work, and follows its run. */
const saveRule = async (
	job: (call: HttpCall) => object,
	move: () => unknown,
	filters: (call: HttpCall) => unknown = () => ({
		filterId: "filter",
		organizeJobId: "job",
	}),
) => {
	let finished = false;
	const requests = mockFetch((call) => {
		if (call.path.endsWith("/config"))
			return {
				accounts: [
					makeAccount({
						accountId: "acc-1",
						folderAppointments: [
							{ role: "Inbox", mailboxId: "inbox", source: "Flagged" },
						],
					}),
				],
			};
		if (call.path.endsWith("/sidebar"))
			return makeSidebar([
				makeMailbox({ mailboxId: "inbox", fullPath: "INBOX" }),
				makeMailbox({ mailboxId: "work", fullPath: "Work" }),
				makeMailbox({ mailboxId: "receipts", fullPath: "Receipts" }),
			]);
		if (call.path.endsWith("/filters")) return filters(call);
		if (call.path.includes("/organize") && !call.path.endsWith("/preview"))
			return {
				organizeJobId: "job",
				state: "Complete",
				matchedCount: 1,
				appliedCount: 1,
				failedCount: 0,
				...job(call),
			};
		if (call.path.endsWith("/messages/move")) return move();
		if (/\/messages\/m\d$/.test(call.path)) return new Promise(() => {});
		return { items: [], matchedCount: 1, messageIds: ["m0"] };
	});
	http = requests;
	const root = createRootRoute({ component: Outlet });
	const mail = createRoute({
		getParentRoute: () => root,
		path: "/mail",
		validateSearch: (search: Record<string, unknown>) => search,
		component: () =>
			createElement(SelectionWizardHost, {
				verb: "organize",
				accountId: "acc-1",
				mailboxId: "inbox",
				onFinished: () => {
					finished = true;
				},
				selection: ["inbox", "work"].map((mailboxId, index) => ({
					id: `m${index}`,
					accountId: "acc-1",
					mailboxId,
					isRead: false,
					sender: "Alice",
					email: "alice@example.com",
					subject: "Hello",
					date: "Today",
				})),
			}),
	});
	const router = createRouter({
		routeTree: root.addChildren([mail]),
		history: createMemoryHistory({ initialEntries: ["/mail?wizard=match"] }),
	});
	await router.load();
	const mounted = createDomHarness({ viewportWidth: 1440 });
	dom = mounted;
	mounted.renderApp(createElement(RouterProvider, { router }));
	const press = async (text: string, selector = "button") => {
		const find = () =>
			mounted
				.queryAll<HTMLButtonElement>(selector)
				.find((el) => el.textContent?.includes(text) && !el.disabled);
		await mounted.waitFor(() => find() !== undefined);
		mounted.click(find() as HTMLElement);
	};
	const step = (name: string) =>
		mounted.waitFor(
			() =>
				(router.state.location.search as { wizard?: string }).wizard === name,
		);
	await press("Its properties");
	await press("Continue");
	await step("properties");
	await press("Continue");
	await step("folder");
	await press("Receipts", '[role="treeitem"]');
	await press("Continue");
	await step("rule");
	await press("Keep doing this");
	await press("Continue");
	await step("name");
	await press("Continue");
	await step("review");
	// Saving waits for the preview, and the sample is asked for after it.
	await mounted.waitFor(() => requests.to("/messages/m0").length > 0);
	await press("Save rule");
	return { mounted, requests, press, finished: () => finished };
};

it("waits for the mail outside the inbox after the rule's own job is done", async () => {
	let answerMove: (answer: unknown) => void = () => {};
	const { mounted, requests, finished } = await saveRule(
		() => ({}),
		() =>
			new Promise((resolve) => {
				answerMove = resolve;
			}),
	);
	await mounted.waitFor(() => requests.to("/messages/move").length === 1);
	await mounted.waitFor(() =>
		mounted.queryClient
			.getQueryCache()
			.getAll()
			.some(
				({ state }) =>
					(state.data as { state?: string } | undefined)?.state === "Complete",
			),
	);
	await mounted.flush();
	assert.match(mounted.text(), /Moving the mail already in your mailbox/);
	assert.equal(finished(), false, "closed while the move was still out");
	answerMove({ successCount: 1, failureCount: 0 });
	await mounted.waitFor(finished);
});

it("says the rule is saved when the mail outside the inbox could not be moved", async () => {
	let broken = true;
	const { mounted, requests, press, finished } = await saveRule(
		() => ({}),
		() =>
			broken
				? httpError(500, "The mail server is busy.")
				: { successCount: 1, failureCount: 0 },
	);
	await mounted.waitFor(() => mounted.text().includes("Rule saved —"));
	assert.match(mounted.text(), /Remit isn't sure about the rest/);
	assert.doesNotMatch(mounted.text(), /stayed/);
	assert.match(mounted.text(), /1 of 2 organized/);
	assert.match(mounted.text(), /Not confirmedAlice/);
	assert.doesNotMatch(mounted.text(), /Not organized/);
	assert.doesNotMatch(mounted.text(), /Nothing has changed|Couldn't save/);
	broken = false;
	await press("Retry 1");
	await mounted.waitFor(finished);
	assert.equal(requests.to("/filters").filter(isPost).length, 1);
	assert.equal(requests.to("/organize").filter(isPost).length, 0);
	assert.deepEqual(
		requests.to("/messages/move").map(({ body }) => body?.messageIds),
		[["m1"], ["m1"]],
	);
});

it("says at once that a move outside the inbox may have failed, while the job runs", async () => {
	const { mounted } = await saveRule(
		() => ({ state: "Running" }),
		() => httpError(500, "The mail server is busy."),
	);
	await mounted.waitFor(() =>
		mounted
			.text()
			.includes("isn't sure about the mail you ticked in other folders"),
	);
	assert.match(mounted.text(), /Moving the mail already in your mailbox/);
	assert.doesNotMatch(mounted.text(), /Retry|Try again/);
});

it("says at once that a move outside the inbox was refused, while the job runs", async () => {
	const { mounted } = await saveRule(
		() => ({ state: "Running" }),
		() => httpError(403, "That folder is read only."),
	);
	await mounted.waitFor(() =>
		mounted.text().includes("That folder is read only."),
	);
	assert.match(mounted.text(), /Mail you ticked in other folders wasn't moved/);
	assert.match(mounted.text(), /Moving the mail already in your mailbox/);
	assert.equal(mounted.query('[aria-label="Notifications"]'), null);
});

it("keeps refused mail apart from the rest when the next pass gets no answer", async () => {
	const { mounted, press } = await saveRule(
		({ method }) => {
			if (method === "POST") throw new TypeError("Failed to fetch");
			return { remainingCount: 320, nextPosition: "p500" };
		},
		() => httpError(403, "That folder is read only."),
	);
	await press("Retry 1");
	await mounted.waitFor(() =>
		mounted.text().includes("Remit isn't sure about the rest"),
	);
	assert.match(
		mounted.text(),
		/The mail below wasn't moved\. That folder is read only\. The rest may have moved too\./,
	);
	assert.match(mounted.text(), /Not organizedAlice/);
	assert.doesNotMatch(mounted.text(), /Not confirmed/);
});

it("goes on where a pass ended, and closes once nothing is left", async () => {
	const { mounted, requests, press, finished } = await saveRule(
		({ method, path }) =>
			method === "POST" || path.endsWith("/next")
				? { organizeJobId: "next" }
				: { remainingCount: 320, nextPosition: "p500" },
		() => ({ successCount: 1, failureCount: 0 }),
	);
	await mounted.waitFor(() => mounted.text().includes("Up to 320 more"));
	assert.equal(finished(), false);
	await press("Continue");
	await mounted.waitFor(finished);
	const [pass] = requests.to("/organize").filter(isPost);
	assert.equal(pass?.body?.filterId, "filter");
	assert.equal(pass?.body?.startPosition, "p500");
	assert.equal(requests.to("/messages/move").length, 1);
});

it("still offers to go on when the status of a finished pass can't be read again", async () => {
	let offline = false;
	const { mounted } = await saveRule(
		() => {
			if (offline) throw new TypeError("Failed to fetch");
			return { remainingCount: 320, nextPosition: "p500" };
		},
		() => ({ successCount: 1, failureCount: 0 }),
	);
	await mounted.waitFor(() => mounted.text().includes("Up to 320 more"));
	offline = true;
	void mounted.queryClient.invalidateQueries();
	await mounted.waitFor(() =>
		mounted.queryClient
			.getQueryCache()
			.getAll()
			.some(
				({ state }) =>
					state.status === "error" &&
					(state.data as { state?: string } | undefined)?.state === "Complete",
			),
	);
	await mounted.flush();
	assert.match(mounted.text(), /Up to 320 more/);
	assert.match(mounted.text(), /Continue/);
	assert.doesNotMatch(mounted.text(), /no longer there|first try/);
});

it("saves a rule once when the answer to the first try is lost", async () => {
	const saved: object[] = [];
	let reachable = false;
	const { mounted, requests, press, finished } = await saveRule(
		() => ({}),
		() => ({ successCount: 1, failureCount: 0 }),
		({ method, body, url }) => {
			if (method === "POST") {
				saved.push({ ...body, filterId: "filter", state: "Active" });
				throw new TypeError("Failed to fetch");
			}
			if (!reachable) return httpError(503);
			return url.includes("continuationToken")
				? { items: saved }
				: { items: [], continuationToken: "page-2" };
		},
	);
	const unsure = "Remit isn't sure the rule is saved";
	await mounted.waitFor(() => mounted.text().includes(unsure));
	assert.doesNotMatch(mounted.text(), /Nothing has changed|Couldn't save/);

	await press("Try again");
	await mounted.waitFor(
		() => requests.to("/filters").filter((call) => !isPost(call)).length === 1,
	);
	await mounted.waitFor(() => mounted.text().includes(unsure));

	reachable = true;
	await press("Try again");
	await mounted.waitFor(finished);
	assert.equal(saved.length, 1);
	assert.deepEqual(
		requests
			.to("/organize")
			.filter(isPost)
			.map(({ body }) => body?.filterId),
		["filter"],
	);
	assert.equal(requests.to("/messages/move").length, 1);
});

it("saves the rule on Try again when it isn't on the server", async () => {
	let creates = 0;
	const { mounted, press, finished } = await saveRule(
		() => ({}),
		() => ({ successCount: 1, failureCount: 0 }),
		({ method }) => {
			if (method !== "POST") return { items: [] };
			creates += 1;
			return creates === 1
				? httpError(503)
				: { filterId: "filter", organizeJobId: "job" };
		},
	);
	await mounted.waitFor(() => mounted.text().includes("Remit isn't sure"));
	await press("Try again");
	await mounted.waitFor(finished);
	assert.equal(creates, 2);
});

it("says nothing has changed when the server refused the rule", async () => {
	const { mounted } = await saveRule(
		() => ({}),
		() => ({ successCount: 1, failureCount: 0 }),
		() => httpError(400, "That folder is gone."),
	);
	await mounted.waitFor(() =>
		mounted.text().includes("Couldn't save the rule"),
	);
	assert.match(mounted.text(), /Nothing has changed\. That folder is gone\./);
});
