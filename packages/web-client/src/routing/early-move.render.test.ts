/**
 * On a slow line somebody goes to another folder while the mail screen's own
 * script is still on its way, and that script arrives before the folder's.
 * React Router 1.170.18 then threw `undefined`, which no error boundary caught,
 * and the page stayed blank (#327, TanStack/router#7753).
 */

import assert from "node:assert/strict";
import { test } from "node:test";
import { setTimeout as wait } from "node:timers/promises";
import { QueryClientProvider } from "@tanstack/react-query";
import { createElement } from "react";
import { createRoot } from "react-dom/client";
import {
	createAppRouter,
	createDomHarness,
	createMemoryHistory,
	RouterProvider,
} from "../test-support/browser-app";
import {
	makeAccount,
	makeConfig,
	makeMailbox,
	makeSidebar,
} from "../test-support/fixtures";
import { mockFetch } from "../test-support/http";

// `act` holds back what a browser draws between two waits: the skeleton.
(
	globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }
).IS_REACT_ACT_ENVIRONMENT = false;

const { ErrorBannerProvider } = await import(
	"../components/ui/ErrorBannerProvider"
);
const { noopTelemetry } = await import("../lib/telemetry");
const { createShellQueryClient } = await import("../shell/query-client");

test("a move to a folder before the mail screen's script is there ends at the folder", async (t) => {
	const http = mockFetch(({ path }) => {
		if (path === "/config")
			return makeConfig([
				makeAccount({ accountId: "acc-1", lastSyncAt: Date.now() }),
			]);
		if (path === "/sidebar")
			return makeSidebar([
				makeMailbox({ mailboxId: "drafts", fullPath: "Drafts" }),
			]);
		if (path.endsWith("/sync/status"))
			return { accountId: "acc-1", syncPhase: "complete", mailboxes: [] };
		return { items: [] };
	});
	const queryClient = createShellQueryClient(false);
	const router = createAppRouter(
		queryClient,
		noopTelemetry,
		createMemoryHistory({ initialEntries: ["/mail/inbox"] }),
	);
	const mailScript = Promise.withResolvers<void>();
	const folderScript = Promise.withResolvers<void>();
	const { "/mail": mail, "/mail/$mailboxId": folder } = router.routesById;
	Object.assign(mail.options, { loader: () => mailScript.promise });
	Object.assign(folder.options, { loader: () => folderScript.promise });
	const dom = createDomHarness({ queryClient });
	const element = document.body.appendChild(document.createElement("div"));
	const root = createRoot(element);
	t.after(() => {
		root.unmount();
		element.remove();
		dom.close();
		http.restore();
	});

	root.render(
		createElement(
			QueryClientProvider,
			{ client: queryClient },
			createElement(
				ErrorBannerProvider,
				null,
				createElement(RouterProvider, { router }),
			),
		),
	);
	// The skeleton shows after 200 ms and then for at least 300 ms, twice.
	await wait(1000);
	router.history.push("/mail/drafts");
	await wait(50);
	mailScript.resolve();
	await wait(50);
	assert.notEqual(element.innerHTML, "", "the page went blank");

	folderScript.resolve();
	await wait(600);
	assert.ok(dom.query('[aria-label="Refresh Drafts"]'), "no folder");
});
