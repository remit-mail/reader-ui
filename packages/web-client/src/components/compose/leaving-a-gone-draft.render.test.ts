/**
 * A draft can be sent or deleted somewhere else while somebody types in it here.
 * Its text can't be saved any more, and it is a new message from the moment
 * somebody leaves it, whichever way they go.
 */

import assert from "node:assert/strict";
import { test } from "node:test";
import { act, createElement } from "react";
import { noopTelemetry } from "../../lib/telemetry";
import {
	createAppRouter,
	createBrowserHistory,
	createDomHarness,
	RouterProvider,
} from "../../test-support/browser-app";
import {
	makeAccount,
	makeConfig,
	makeSidebar,
	makeUserSettings,
} from "../../test-support/fixtures";
import { httpError, mockFetch } from "../../test-support/http";

const AUTOSAVE_MS = 2200;
let run = 0;

for (const width of [1440, 390])
	for (const wayOut of ["Close", "Back", "another folder"])
		for (const known of [true, false])
			test(`text typed in a draft that is gone comes back after ${wayOut} at ${width} pixels, left ${known ? "after" : "before"} the app knew`, async (t) => {
				run += 1;
				const id = `gone-${run}`;
				const typed = `Typed here ${run}`;
				const created: unknown[] = [];
				let isGone = false;
				const draft = {
					outboxMessageId: id,
					accountId: "acc-1",
					fromAddress: "alice@example.com",
					toAddresses: ["friend@example.com"],
					ccAddresses: [],
					bccAddresses: [],
					references: [],
					attachments: [],
					subject: "Lunch",
					textBody: "Body",
					status: "draft",
				};
				const http = mockFetch(({ path, method, body }) => {
					if (path === "/config")
						return makeConfig([makeAccount({ accountId: "acc-1" })]);
					if (path === "/settings") return makeUserSettings();
					if (path === "/sidebar") return makeSidebar([]);
					if (path.endsWith("/outbox") && method === "POST") {
						created.push(body?.subject);
						return { ...draft, ...body, outboxMessageId: `new-${run}` };
					}
					if (path.includes(`/outbox/${id}`))
						return isGone ? httpError(404, "Not found") : draft;
					return { items: [] };
				});
				window.history.replaceState(null, "", "/mail/inbox");
				const history = createBrowserHistory();
				const dom = createDomHarness({ viewportWidth: width });
				t.after(() => {
					dom.close();
					history.destroy();
					http.restore();
				});
				const router = createAppRouter(dom.queryClient, noopTelemetry, history);
				await router.load();
				dom.renderApp(createElement(RouterProvider, { router }));
				const go = (to: string) => act(() => router.navigate({ to }));
				const subject = () =>
					document.querySelector<HTMLInputElement>("input[data-subject-field]");
				const shown = () => document.body.textContent ?? "";

				await go(`/mail/inbox/compose/${id}`);
				await dom.waitFor(() => subject()?.value === "Lunch", "it", 10_000);
				await dom.wait(50);
				isGone = true;
				dom.type(subject() as HTMLInputElement, typed);
				if (known)
					await dom.waitFor(
						() => /This draft is no longer here/.test(shown()),
						"the alert",
						4000,
					);

				if (wayOut === "Back") await act(() => window.history.back());
				else if (wayOut === "Close")
					dom.click(
						document.querySelector('button[aria-label="Close"]') as Element,
					);
				else await go("/mail/flagged");
				await dom.waitFor(() => subject() === null, "the message to go", 4000);
				await dom.waitFor(
					() => /To go on with your text, start a new message/.test(shown()),
					"the way back",
					4000,
				);
				assert.doesNotMatch(shown(), /Discard draft/);

				await go("/mail/inbox/compose");
				await dom.waitFor(() => subject()?.value === typed, "the text", 10_000);
				await dom.wait(AUTOSAVE_MS);
				assert.deepEqual(created, [typed]);
				assert.doesNotMatch(shown(), /To go on with your text/);
			});
