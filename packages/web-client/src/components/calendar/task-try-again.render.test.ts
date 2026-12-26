/** A refused save leaves the task's form open, and "Try again" sends what it holds. */
import assert from "node:assert/strict";
import { test } from "node:test";
import { createElement } from "react";
import { noopTelemetry } from "../../lib/telemetry";
import {
	calendars,
	STORY_WEEK,
	staffingTask,
	taskList,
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

const TASK = `/calendar-tasks/${staffingTask.calendarTaskId}`;

test("Try again on a task sends the edited fields, and a save closes the form", async (t) => {
	let refusing = true;
	let stored = staffingTask;
	const http = mockFetch(({ method, path, body }) => {
		if (path === TASK && method !== "GET") {
			if (refusing)
				return Response.json(
					{ message: "The server is busy" },
					{ status: 503 },
				);
			stored = { ...stored, ...body };
		}
		if (path === TASK) return stored;
		if (path === "/calendar-tasks") return { items: [stored] };
		if (path === "/config")
			return makeConfig([makeAccount({ accountId: "acc-1" })]);
		if (path === "/settings") return makeUserSettings();
		if (path === "/sidebar") return makeSidebar([]);
		if (path === "/calendars") return { items: [...calendars, taskList] };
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
		createMemoryHistory({
			initialEntries: [`${STORY_WEEK}/task/${staffingTask.calendarTaskId}`],
		}),
	);
	await router.load();
	dom.renderApp(createElement(RouterProvider, { router }));

	const button = (name: string) =>
		dom.queryAll("button").find((node) => node.textContent?.trim() === name);
	const press = async (name: string) => {
		await dom.waitFor(() => button(name) !== undefined, name, 10_000);
		dom.click(button(name) as Element);
	};
	const title = () => dom.query<HTMLInputElement>('input[aria-label="Title"]');
	const saves = () => http.to(TASK).filter(({ method }) => method !== "GET");

	await press("Edit");
	dom.type(dom.byLabel("Title"), "Lunch");
	await press("Save");
	await dom.waitFor(() => button("Try again") !== undefined, "the refusal");
	assert.equal(title()?.value, "Lunch");

	refusing = false;
	dom.type(dom.byLabel("Title"), "Dinner");
	await press("Try again");
	assert.equal(button("Try again"), undefined);
	await dom.waitFor(() => title() === null, "the form to close");

	assert.deepEqual(
		saves().map(({ body }) => body?.summary),
		["Lunch", "Dinner"],
	);
	assert.equal(button("Try again"), undefined);
});
