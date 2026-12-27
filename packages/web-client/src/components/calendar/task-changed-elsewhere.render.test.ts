/** What a person typed in a task, or pressed on it, meets a newer version of it. */
import assert from "node:assert/strict";
import { type TestContext, test } from "node:test";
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
import { type HttpCall, mockFetch } from "../../test-support/http";

const TASK = `/calendar-tasks/${staffingTask.calendarTaskId}`;
const CHANGED = "This task has changed since you opened it";

/** The task open in its popup, on a server that keeps to `If-Match`. */
const openTask = async (t: TestContext) => {
	const server = {
		stored: staffingTask as typeof staffingTask | undefined,
		version: 1,
		/** Answers a request in the place of the server, once it has done it. */
		instead: (_call: HttpCall): Response | undefined => undefined,
	};
	const put = (change: Partial<typeof staffingTask>) => {
		server.version += 1;
		server.stored = {
			...staffingTask,
			...server.stored,
			...change,
			etag: `etag-${server.version}`,
		};
	};
	const answerTask = ({ method, headers, body }: HttpCall) => {
		if (method === "GET") return server.stored;
		if (headers["if-match"] !== server.stored?.etag)
			return Response.json({ message: "Precondition" }, { status: 412 });
		if (method === "DELETE") server.stored = undefined;
		else put(body ?? {});
		return server.stored;
	};
	const http = mockFetch((call) => {
		const { path } = call;
		if (path === TASK) {
			const answer = answerTask(call);
			return server.instead(call) ?? answer;
		}
		if (path === "/calendar-tasks")
			return { items: server.stored ? [server.stored] : [] };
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
		dom
			.queryAll<HTMLButtonElement>("button")
			.find(
				(node) =>
					(node.getAttribute("aria-label") ?? node.textContent?.trim()) ===
					name,
			);
	const press = async (name: string) => {
		await dom.waitFor(() => button(name)?.disabled === false, name, 10_000);
		dom.click(button(name) as Element);
	};
	const shows = (text: string) =>
		dom.waitFor(() => dom.text().includes(text), text);
	const title = () =>
		dom.query<HTMLInputElement>('input[aria-label="Title"]')?.value;
	const heading = () => dom.query('[role="dialog"] h2')?.textContent;
	/** The card draws what was read a tick later. */
	const headed = (text: string) =>
		dom.waitFor(() => heading() === text, `the heading ${text}`);
	const newer = () =>
		dom.query('section[aria-label="The task now"]')?.textContent ?? "";
	const writes = () =>
		http
			.to(TASK)
			.filter(({ method }) => method !== "GET")
			.map(({ method, headers, body }) => [
				method,
				headers["if-match"],
				...(body ? [body.summary ?? body.completed] : []),
			]);
	return {
		dom,
		server,
		put,
		button,
		press,
		shows,
		title,
		headed,
		newer,
		writes,
	};
};

const lostAnswer = () =>
	Response.json({ message: "No answer" }, { status: 503 });

test("a refused save shows the newer version beside what was typed, and Save mine puts it over that version", async (t) => {
	const task = await openTask(t);
	await task.press("Edit");
	task.dom.type(task.dom.byLabel("Title"), "Lunch");
	task.put({ summary: "Dinner", description: "", completed: true });
	await task.press("Save");
	await task.shows(CHANGED);

	assert.equal(task.title(), "Lunch");
	assert.match(task.newer(), /Dinner.*Done.*\(No description\)/);
	assert.equal(task.server.stored?.summary, "Dinner");
	assert.equal(task.button("Save"), undefined);
	assert.equal(task.button("Try again"), undefined);

	task.dom.type(task.dom.byLabel("Title"), "Late lunch");
	task.put({ summary: "Supper" });
	await task.press("Save mine");
	await task.dom.waitFor(() => task.newer().includes("Supper"), "the newest");
	assert.equal(task.server.stored?.summary, "Supper");

	await task.press("Save mine");
	await task.dom.waitFor(() => task.title() === undefined, "the form to close");
	assert.equal(task.server.stored?.summary, "Late lunch");
	assert.equal(task.server.stored?.completed, true);
	assert.deepEqual(task.writes(), [
		["PATCH", "etag-1", "Lunch"],
		["PATCH", "etag-2", "Late lunch"],
		["PATCH", "etag-3", "Late lunch"],
	]);
});

test("Discard mine leaves the newer version as it is and shows it", async (t) => {
	const task = await openTask(t);
	await task.press("Edit");
	task.dom.type(task.dom.byLabel("Title"), "Lunch");
	task.put({ summary: "Dinner" });
	await task.press("Save");
	await task.press("Discard mine");

	assert.equal(task.title(), undefined);
	await task.headed("Dinner");
	assert.equal(task.server.stored?.summary, "Dinner");
	assert.equal(task.writes().length, 1);
});

test("a newer version that was read under an open form is not overwritten either", async (t) => {
	const task = await openTask(t);
	await task.press("Edit");
	task.dom.type(task.dom.byLabel("Title"), "Lunch");
	task.put({ summary: "Dinner" });
	await task.dom.queryClient.invalidateQueries();
	await task.press("Save");
	await task.shows(CHANGED);

	assert.equal(task.title(), "Lunch");
	assert.match(task.newer(), /Dinner/);
	assert.equal(task.server.stored?.summary, "Dinner");
});

test("what was typed stays when the newer version can't be read, and Try again looks for it again", async (t) => {
	const task = await openTask(t);
	await task.press("Edit");
	task.dom.type(task.dom.byLabel("Title"), "Lunch");
	task.put({ summary: "Dinner" });
	task.server.instead = ({ method }) =>
		method === "GET" ? lostAnswer() : undefined;
	await task.press("Save");
	await task.shows("the new version couldn't be read");
	assert.equal(task.title(), "Lunch");

	task.server.instead = () => undefined;
	await task.press("Try again");
	await task.dom.waitFor(() => task.newer().includes("Dinner"), "the newer");
	assert.equal(task.title(), "Lunch");
	assert.equal(task.server.stored?.summary, "Dinner");
});

test("a save that worked while its answer got lost is not a newer version of somebody else", async (t) => {
	const task = await openTask(t);
	await task.press("Edit");
	task.dom.type(task.dom.byLabel("Title"), "Lunch");
	task.server.instead = ({ method }) =>
		method === "PATCH" ? lostAnswer() : undefined;
	await task.press("Save");
	await task.shows("Couldn't save the task");
	task.server.instead = () => undefined;
	await task.press("Try again");
	await task.dom.waitFor(() => task.title() === undefined, "the form to close");
	await task.headed("Lunch");
	assert.equal(task.button("Try again"), undefined);
});

test("Try again after a refused Delete deletes the task as it is now", async (t) => {
	const task = await openTask(t);
	await task.shows("Mark done");
	task.put({ summary: "Dinner" });
	await task.press("Delete");
	await task.shows(CHANGED);
	await task.headed("Dinner");
	assert.equal(task.server.stored?.summary, "Dinner");

	await task.press("Try again");
	await task.dom.waitFor(
		() => task.server.stored === undefined && !task.button("Try again"),
		"the popup to close",
	);
	assert.deepEqual(task.writes(), [
		["DELETE", "etag-1"],
		["DELETE", "etag-2"],
	]);
});

test("a refused Delete in the form shows the newer version first and keeps what was typed", async (t) => {
	const task = await openTask(t);
	await task.press("Edit");
	task.dom.type(task.dom.byLabel("Title"), "Lunch");
	task.put({ summary: "Dinner" });
	await task.dom.queryClient.invalidateQueries();
	await task.press("Delete");
	await task.shows("so it isn't deleted");
	assert.equal(task.title(), "Lunch");
	assert.match(task.newer(), /Dinner/);

	await task.press("Save");
	await task.shows("so what you typed isn't saved");
	assert.equal(task.server.stored?.summary, "Dinner");
});

test("Mark done keeps the version it was pressed on, and is not tried again on another one", async (t) => {
	const task = await openTask(t);
	task.server.instead = ({ method }) =>
		method === "PATCH" ? lostAnswer() : undefined;
	await task.press("Mark done");
	await task.shows("Couldn't save the task");
	// The first try worked, and somebody has opened the task again since.
	task.put({ summary: "Dinner", completed: false });
	await task.dom.queryClient.invalidateQueries();
	await task.shows("Dinner");
	task.server.instead = () => undefined;
	await task.press("Try again");
	await task.shows("so it isn't marked done");

	assert.equal(task.server.stored?.completed, false);
	assert.equal(task.button("Try again"), undefined);
	assert.deepEqual(task.writes(), [
		["PATCH", "etag-1", true],
		["PATCH", "etag-1", true],
	]);

	await task.press("Mark done");
	await task.dom.waitFor(() => task.server.stored?.completed === true, "done");
	assert.equal(task.server.stored?.summary, "Dinner");
});
