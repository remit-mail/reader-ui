// biome-ignore lint/style/useFilenamingConvention: TanStack Router convention
import assert from "node:assert/strict";
import { test } from "node:test";
import { createElement } from "react";
import { createDomHarness } from "../../test-support/dom";
import { httpError, mockFetch } from "../../test-support/http";
import { VipGroupPane } from "./senders";

const suggestion = (addressId: string, displayName: string) => ({
	addressId,
	displayName,
	normalizedEmail: `${addressId}@example.com`,
	inboundCount: 3,
	outboundCount: 1,
	replyCount: 1,
});

test("a refused Add VIP says so at its own row until it works", async (t) => {
	const suggestions = [
		suggestion("alex", "Alex"),
		suggestion("robin", "Robin"),
	];
	const refused = new Set(["alex", "robin"]);
	const http = mockFetch(({ method, path }) => {
		if (method === "GET") return { suggestions };
		const addressId = path.split("/").at(-1) ?? "";
		if (refused.has(addressId)) return httpError(500, "Try again later.");
		suggestions.splice(
			suggestions.findIndex((one) => one.addressId === addressId),
			1,
		);
		return {};
	});
	const dom = createDomHarness();
	t.after(() => {
		dom.close();
		http.restore();
	});
	const addVip = (index: number) =>
		dom.click(
			dom
				.queryAll("button")
				.filter((button) => button.textContent === "Add VIP")[index],
		);
	const alerts = () =>
		dom.queryAll('[role="alert"]').map((alert) => alert.textContent);
	const alexSays = "Couldn't add Alex as a VIPTry again later.";
	const robinSays = "Couldn't add Robin as a VIPTry again later.";

	dom.renderApp(createElement(VipGroupPane, { query: "" }));
	await dom.waitFor(() => dom.text().includes("Robin"));

	addVip(0);
	await dom.waitFor(() => alerts().length === 1);
	assert.deepEqual(alerts(), [alexSays]);

	addVip(1);
	await dom.waitFor(() => alerts().length === 2);
	assert.deepEqual(alerts(), [alexSays, robinSays], "the first one stays");

	refused.delete("alex");
	addVip(0);
	await dom.waitFor(() => !dom.text().includes("Alex"));
	assert.deepEqual(alerts(), [robinSays]);
});

test("the rows and the refusal stay when the lists can't be read again", async (t) => {
	let serverIsGone = false;
	const http = mockFetch(() =>
		serverIsGone
			? httpError(503, "Try again later.")
			: { suggestions: [suggestion("alex", "Alex")] },
	);
	const dom = createDomHarness();
	t.after(() => {
		dom.close();
		http.restore();
	});
	dom.renderApp(createElement(VipGroupPane, { query: "" }));
	await dom.waitFor(() => dom.text().includes("Alex"));

	serverIsGone = true;
	dom.click(dom.queryAll("button")[0]);
	await dom.waitFor(() => http.calls.length === 3);
	await dom.waitFor(() => dom.text().includes("Couldn't add Alex as a VIP"));
	assert.equal(dom.text().includes("Couldn't load"), false);
});
