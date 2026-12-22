import assert from "node:assert/strict";
import { test } from "node:test";
import { unifiedThreadOperationsListAllThreadsOptions } from "@remit/api-http-client/@tanstack/react-query.gen.ts";
import { onlineManager, useQuery } from "@tanstack/react-query";
import { createElement } from "react";
import { STORED_HEADER } from "../lib/offline-store";
import { invalidateSidebar, sidebarOptions } from "../lib/sidebar";
import { createDomHarness } from "../test-support/dom";
import { makeLabel, makeSidebar } from "../test-support/fixtures";
import { mockFetch } from "../test-support/http";
import { createShellQueryClient } from "./query-client";

test("focusing the window requests nothing for a stale query on screen", async (t) => {
	const http = mockFetch(() => ({ items: [] }));
	const dom = createDomHarness({ queryClient: createShellQueryClient(true) });
	t.after(() => {
		dom.close();
		http.restore();
	});
	function ThreadList() {
		const { data } = useQuery({
			...unifiedThreadOperationsListAllThreadsOptions(),
			staleTime: 0,
		});
		return createElement("p", null, data ? "loaded" : "loading");
	}
	dom.renderApp(createElement(ThreadList));
	await dom.waitFor(() => dom.text().includes("loaded"));

	dom.dispatch(dom.window, new Event("visibilitychange"));
	await dom.wait(10);

	assert.equal(http.calls.length, 1);
});

test("the sidebar's offline copy never replaces rows on screen, and reconnecting replaces it", async (t) => {
	let online = false;
	const row = (name: string) =>
		makeSidebar([], [makeLabel({ labelId: "label-1", name })]);
	const http = mockFetch(() =>
		online
			? row("Renamed")
			: new Response(JSON.stringify(row("Saved")), {
					headers: {
						"content-type": "application/json",
						[STORED_HEADER]: "true",
					},
				}),
	);
	const queryClient = createShellQueryClient(true);
	const dom = createDomHarness({ queryClient });
	t.after(() => {
		onlineManager.setOnline(true);
		dom.close();
		http.restore();
	});
	function Sidebar() {
		const { data } = useQuery(sidebarOptions());
		return createElement("p", null, data?.labels[0]?.name);
	}
	onlineManager.setOnline(false);
	dom.renderApp(createElement(Sidebar));
	await dom.waitFor(() => dom.text() === "Saved");

	await invalidateSidebar(queryClient);
	assert.equal(
		queryClient.getQueryState(sidebarOptions().queryKey)?.status,
		"error",
		"a refresh answered from the offline copy brought nothing",
	);

	online = true;
	onlineManager.setOnline(true);
	await dom.waitFor(() => dom.text() === "Renamed");
});
