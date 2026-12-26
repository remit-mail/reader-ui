/** Both forms for a new event save it under the one id it opened with. */
import assert from "node:assert/strict";
import { test } from "node:test";
import { createElement } from "react";
import { noopTelemetry } from "../../lib/telemetry";
import {
	calendars,
	STORY_WEEK,
} from "../../mocks/story-frame/calendar-story-fixtures";
import {
	createAppRouter,
	createDomHarness,
	createMemoryHistory,
	RouterProvider,
} from "../../test-support/browser-app";
import {
	makeAccount,
	makeConfig,
	makeSidebar,
	makeUserSettings,
} from "../../test-support/fixtures";
import { mockFetch } from "../../test-support/http";

const CONFLICT =
	"This calendar changed while you were writing. Press Save again.";

test("saving a new event again sends its id again, from either form", async (t) => {
	let status = 412;
	const http = mockFetch(({ method, path }) => {
		if (method === "POST" && path === "/calendar-events")
			return Response.json(
				status === 201
					? { calendarObjectId: "evt-new", sends: [] }
					: { code: "precondition_failed", message: "changed" },
				{ status },
			);
		if (path === "/config")
			return makeConfig([makeAccount({ accountId: "acc-1" })]);
		if (path === "/settings") return makeUserSettings();
		if (path === "/sidebar") return makeSidebar([]);
		if (path === "/calendars") return { items: calendars };
		return { items: [] };
	});
	const dom = createDomHarness();
	t.after(() => {
		dom.close();
		http.restore();
	});
	const router = createAppRouter(
		dom.queryClient,
		noopTelemetry,
		createMemoryHistory({ initialEntries: [STORY_WEEK] }),
	);
	await router.load();
	dom.renderApp(createElement(RouterProvider, { router }));

	const named = (name: string) =>
		dom
			.queryAll("button")
			.find(
				(button) =>
					(button.getAttribute("aria-label") ?? button.textContent)?.trim() ===
					name,
			);
	const press = async (name: string) => {
		await dom.waitFor(() => named(name) !== undefined, name, 10_000);
		dom.click(named(name) as Element);
	};
	const saves = () =>
		http.to("/calendar-events").filter(({ method }) => method === "POST");
	const save = async (title: string) => {
		const before = saves().length;
		await dom.waitFor(
			() => dom.query('input[aria-label="Title"]') !== null,
			"the form",
		);
		dom.type(dom.byLabel("Title"), title);
		await press("Save");
		await dom.waitFor(() => saves().length > before, "the save");
	};
	const saysConflict = () =>
		dom.waitFor(() => dom.text().includes(CONFLICT), "the conflict");

	await press("New event");
	await save("Lunch");
	await saysConflict();
	await press("More options");
	await dom.waitFor(
		() => dom.query("[data-event-sidebar]") !== null,
		"the full form",
	);
	await save("Late lunch");
	await saysConflict();
	status = 201;
	await save("Dinner");
	await dom.waitFor(
		() => dom.query("[data-event-sidebar]") === null,
		"the full form to close",
	);
	await press("New event");
	await save("Breakfast");

	const sent = saves().map(({ body }) => body);
	assert.deepEqual(
		sent.map((body) => body?.summary),
		["Lunch", "Late lunch", "Dinner", "Breakfast"],
	);
	const [first, second, third, next] = sent.map((body) => body?.eventId);
	assert.match(String(first), /^[0-9a-f]{32}$/);
	assert.deepEqual([second, third], [first, first]);
	assert.match(String(next), /^[0-9a-f]{32}$/);
	assert.notEqual(next, first);
});
