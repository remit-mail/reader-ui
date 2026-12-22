import assert from "node:assert/strict";
import { test } from "node:test";
import { unifiedThreadOperationsListAllThreadsOptions } from "@remit/api-http-client/@tanstack/react-query.gen.ts";
import { onlineManager, useQuery } from "@tanstack/react-query";
import { createElement } from "react";
import { sidebarOptions } from "../lib/sidebar";
import { createDomHarness } from "../test-support/dom";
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

test("reconnecting replaces the offline copy of the sidebar", async (t) => {
	const http = mockFetch(() => ({ items: [] }));
	const dom = createDomHarness({ queryClient: createShellQueryClient(true) });
	t.after(() => {
		onlineManager.setOnline(true);
		dom.close();
		http.restore();
	});
	function Sidebar() {
		const { data } = useQuery(sidebarOptions());
		return createElement("p", null, data ? "loaded" : "loading");
	}
	onlineManager.setOnline(false);
	dom.renderApp(createElement(Sidebar));
	await dom.waitFor(() => dom.text().includes("loaded"));

	onlineManager.setOnline(true);
	await dom.waitFor(() => http.to("/sidebar").length === 2);
});
