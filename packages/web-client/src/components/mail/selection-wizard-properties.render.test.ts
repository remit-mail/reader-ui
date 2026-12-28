/**
 * Changing every mail with the same properties, which is more than one page of the
 * preview: the question tells the whole number, and the job covers that mail.
 */

import "../../test-support/client-router";
import assert from "node:assert/strict";
import { afterEach, it } from "node:test";
import type { Verb } from "@remit/ui";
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

let dom: DomHarness | undefined;
let http: HttpMock | undefined;
afterEach(() => {
	dom?.close();
	http?.restore();
});

const PAGES: Record<string, object> = {
	first: { matchedCount: 500, nextPosition: "second" },
	second: { matchedCount: 500, nextPosition: "third" },
	third: { matchedCount: 234, nextPosition: "" },
};

const job = (state: string, appliedCount: number): object => ({
	organizeJobId: "job",
	state,
	matchedCount: appliedCount,
	appliedCount,
	failedCount: 0,
});
const DONE = job("Complete", 1234);

const isCreate = ({ method, path }: HttpCall) =>
	method === "POST" && path.endsWith("/organize");

/** Opens the wizard on one mail, and walks it to the question about its properties. */
const askAbout = async (
	verb: Verb,
	create: () => unknown = () => ({ organizeJobId: "job", state: "Pending" }),
	{ status = () => DONE, stop = () => DONE } = {},
) => {
	let finished = false;
	const requests = mockFetch((call) => {
		if (call.path.endsWith("/config"))
			return {
				accounts: [
					makeAccount({
						accountId: "acc-1",
						folderAppointments: [
							{ role: "Junk", mailboxId: "junk", source: "Flagged" },
						],
					}),
				],
			};
		if (call.path.endsWith("/sidebar"))
			return makeSidebar([
				makeMailbox({ mailboxId: "inbox", fullPath: "INBOX" }),
				makeMailbox({ mailboxId: "junk", fullPath: "Junk" }),
			]);
		if (call.path.endsWith("/organize/preview"))
			return {
				messageIds: ["m0"],
				startPosition: "counted",
				...PAGES[String(call.body?.startPosition ?? "first")],
			};
		if (isCreate(call)) return create();
		if (/\/organize\/job(-2)?$/.test(call.path)) return status();
		if (call.path.endsWith("/organize/job/stop")) return stop();
		if (call.path.endsWith("/messages/m0"))
			return {
				envelope: {
					messageId: "m0",
					from: [{ normalizedEmail: "shop@example.com", displayName: "Shop" }],
					subject: "An offer",
					date: 0,
				},
			};
		return { items: [] };
	});
	http = requests;
	const root = createRootRoute({ component: Outlet });
	const mail = createRoute({
		getParentRoute: () => root,
		path: "/mail",
		validateSearch: (search: Record<string, unknown>) => search,
		component: () =>
			createElement(SelectionWizardHost, {
				verb,
				accountId: "acc-1",
				mailboxId: "inbox",
				onFinished: () => {
					finished = true;
				},
				selection: [
					{
						id: "m0",
						accountId: "acc-1",
						mailboxId: "inbox",
						isRead: false,
						sender: "Shop",
						email: "shop@example.com",
						subject: "An offer",
						date: "Today",
					},
				],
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
	const press = async (text: string) => {
		const find = () =>
			mounted
				.queryAll<HTMLButtonElement>("button")
				.find((el) => el.textContent?.includes(text) && !el.disabled);
		await mounted.waitFor(() => find() !== undefined, `the button ${text}`);
		mounted.click(find() as HTMLElement);
	};
	const step = (name: string) =>
		mounted.waitFor(
			() =>
				(router.state.location.search as { wizard?: string }).wizard === name,
			`the step ${name}`,
		);
	await press("Its properties");
	await press("Continue");
	await step("properties");
	await press("Continue");
	await step("review");
	await mounted.waitFor(
		() => mounted.text().includes(`and ${(1233).toLocaleString()} more`),
		"the number of all pages",
	);
	return {
		mounted,
		press,
		finished: () => finished,
		creates: () => requests.calls.filter(isCreate).map(({ body }) => body),
		requests,
	};
};

for (const [verb, button, action] of [
	["delete", "Delete", { actionMailboxId: "\\Trash", actionLabelId: "None" }],
	["markRead", "Mark", { actionMailboxId: "None", actionLabelId: "\\Seen" }],
	["junk", "Junk", { actionMailboxId: "junk", actionLabelId: "None" }],
] as const) {
	it(`covers every mail that was counted: ${verb}`, async () => {
		const { mounted, press, finished, creates, requests } =
			await askAbout(verb);

		await press(button);
		await mounted.waitFor(finished, "the wizard to close");

		const [create, ...more] = creates();
		assert.deepEqual(more, []);
		assert.deepEqual(create, {
			matchOperator: "Or",
			literalClauses: [{ field: "From", value: "shop@example.com" }],
			...action,
			startPosition: "counted",
		});
		assert.equal(
			requests.calls.filter(({ path }) =>
				/\/messages\/(delete|move|flags)$/.test(path),
			).length,
			0,
		);
	});
}

it("asks for a Trash folder when the account has none, and then goes on", async () => {
	let isAppointed = false;
	const { mounted, press, creates, finished } = await askAbout("delete", () =>
		isAppointed
			? { organizeJobId: "job", state: "Pending" }
			: new Response(
					JSON.stringify({
						status: 409,
						message: "This account has no Trash folder.",
						code: "folder_role_unresolved",
						details: { reason: "none", role: "Trash", accountId: "acc-1" },
					}),
					{ status: 409, headers: { "content-type": "application/json" } },
				),
	);

	await press("Delete");

	await mounted.waitFor(
		() => mounted.text().includes("No folder is set as Trash"),
		"the question for a folder",
	);
	assert.match(mounted.text(), /Nothing has been deleted/);
	assert.doesNotMatch(mounted.text(), /isn't sure/);
	assert.equal(finished(), false);

	isAppointed = true;
	mounted.click(mounted.byLabel("Set Junk, 0 messages, as Trash"));
	await press("Set as Trash and delete");
	await mounted.waitFor(finished, "the wizard to close");

	const [refused, again, ...more] = creates();
	assert.deepEqual(more, []);
	assert.deepEqual(again, refused);
	assert.equal(again?.startPosition, "counted");
});

for (const verb of ["delete", "markRead"] as const) {
	it(`stops the run, and goes on with the same mail on Try again: ${verb}`, async () => {
		let status = job("Running", 500);
		let tries = 0;
		const { mounted, press, creates, finished, requests } = await askAbout(
			verb,
			() => {
				tries += 1;
				return {
					organizeJobId: tries === 1 ? "job" : "job-2",
					state: "Pending",
				};
			},
			{
				status: () => status,
				stop: () => {
					status = job("Stopped", 500);
					return status;
				},
			},
		);
		await press(verb === "delete" ? "Delete" : "Mark");

		await press("Stop the run");
		await mounted.waitFor(
			() => mounted.text().includes("Stopped after 500"),
			"the end of the run",
		);
		assert.match(
			mounted.text(),
			new RegExp(`500 of ${(1234).toLocaleString()}`),
		);
		assert.equal(requests.to("/organize/job/stop").length, 1);
		assert.equal(finished(), false);

		status = DONE;
		await press("Try again");
		await mounted.waitFor(finished, "the wizard to close");
		const [first, again, ...more] = creates();
		assert.deepEqual(more, []);
		assert.deepEqual(again, first);
	});
}

it("says that a run couldn't be stopped, and keeps showing it", async () => {
	const { mounted, press } = await askAbout("delete", undefined, {
		status: () => job("Running", 500),
		stop: () => httpError(500, "The server is busy."),
	});
	await press("Delete");

	await press("Stop the run");

	await mounted.waitFor(
		() => mounted.text().includes("Couldn't stop the run"),
		"the message",
	);
	assert.match(mounted.text(), /Stop the run/);
	assert.doesNotMatch(mounted.text(), /Stopped after/);
});
