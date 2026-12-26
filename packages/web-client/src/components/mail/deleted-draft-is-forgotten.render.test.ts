/** A draft that is thrown away in Drafts leaves nothing behind on the device. */
import assert from "node:assert/strict";
import { afterEach, it } from "node:test";
import {
	type AnyRouter,
	createMemoryHistory,
	createRootRoute,
	createRouter,
	RouterContextProvider,
} from "@tanstack/react-router";
import { createElement } from "react";
import { MailContext, type MailContextValue } from "../../lib/mail-context";
import { writeTakenOut } from "../../lib/taken-out";
import { createDomHarness, type DomHarness } from "../../test-support/dom";
import { type HttpMock, httpError, mockFetch } from "../../test-support/http";
import { DraftsView } from "./DraftsView";

let harness: DomHarness;
let http: HttpMock;

(globalThis as { self?: typeof globalThis }).self ??= globalThis;

afterEach(() => {
	localStorage.clear();
	harness.close();
	http.restore();
});

it("forgets which files were taken out, once the draft is deleted", async () => {
	let isRefused = true;
	http = mockFetch((call) => {
		if (call.method === "DELETE") return isRefused ? httpError(500, "No") : {};
		return {
			items: [
				{
					outboxMessageId: "draft-1",
					accountId: "acc-1",
					toAddresses: ["bob@example.com"],
					subject: "Fwd: Plans",
					status: "draft",
					updatedAt: 0,
				},
			],
		};
	});
	harness = createDomHarness();
	writeTakenOut("draft-1", new Set(["3"]));
	harness.renderApp(
		createElement(RouterContextProvider, {
			router: createRouter({
				routeTree: createRootRoute(),
				history: createMemoryHistory({ initialEntries: ["/"] }),
			}) as unknown as AnyRouter,
			// biome-ignore lint/correctness/noChildrenProp: RouterContextProvider types `children` as a required prop, which createElement's rest-argument form does not satisfy
			children: createElement(
				MailContext.Provider,
				{ value: { searchInput: "" } as MailContextValue },
				createElement(DraftsView, {
					accountId: "acc-1",
					imapThreads: [],
					isLoading: false,
					failure: undefined,
					shownSearch: { query: "", answer: "answered" },
					listFilter: undefined,
					listSearchText: undefined,
					title: "Drafts",
				}),
			),
		}),
	);
	const remove = () => {
		const button = harness.query("[title='Delete draft']");
		assert.ok(button);
		harness.click(button);
	};
	const deletes = () =>
		http.calls.filter(({ method }) => method === "DELETE").length;
	await harness.waitFor(() => /Fwd: Plans/.test(harness.text()), "the draft");
	remove();
	await harness.waitFor(() => deletes() === 1, "the refused delete");
	await harness.wait(50);
	assert.equal(localStorage.length, 1);

	isRefused = false;
	remove();
	await harness.waitFor(() => localStorage.length === 0, "nothing left");
});
