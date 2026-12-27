/** What a person typed in a task, or pressed on it, survives a refusal and a task that changed elsewhere. */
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
		added: [] as (typeof staffingTask)[],
		version: 1,
		/** Answers a request in the place of the server, once it has done it. */
		instead: (
			_call: HttpCall,
		): Response | undefined | Promise<Response | undefined> => undefined,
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
		if (!server.stored)
			return Response.json({ message: "no task" }, { status: 404 });
		if (method === "GET") return server.stored;
		if (headers["if-match"] !== server.stored.etag)
			return Response.json({ message: "Precondition" }, { status: 412 });
		if (method === "DELETE") server.stored = undefined;
		else put(body ?? {});
		return server.stored;
	};
	const add = ({ body }: HttpCall) => {
		const calendarTaskId = `new-${server.added.length + 1}`;
		server.added.push({ ...staffingTask, ...body, calendarTaskId });
		return server.added.at(-1);
	};
	const http = mockFetch(async (call) => {
		const { path } = call;
		if (path === TASK) {
			const answer = answerTask(call);
			return (await server.instead(call)) ?? answer;
		}
		if (path === "/calendar-tasks" && call.method === "POST")
			return (await server.instead(call)) ?? add(call);
		if (path === "/calendar-tasks")
			return {
				items: [...(server.stored ? [server.stored] : []), ...server.added],
			};
		if (path === "/config")
			return makeConfig([makeAccount({ accountId: "acc-1" })]);
		if (path === "/settings") return makeUserSettings();
		if (path === "/sidebar") return makeSidebar([]);
		if (path === "/calendars") return { items: [...calendars, taskList] };
		return { items: [] };
	});
	const dom = createDomHarness();
	// Without its block the popup goes to the corner, which jsdom can't measure.
	Object.assign(globalThis, {
		DOMRect: { fromRect: () => dom.document.body.getBoundingClientRect() },
	});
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
	const closed = () =>
		dom.waitFor(() => !dom.query('[role="dialog"]'), "the popup to close");
	/** The block of the task in the week. */
	const drawn = () =>
		dom
			.queryAll('[aria-label^="Task:"]')
			.some((node) => !node.closest('[role="dialog"]'));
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
		router,
		add,
		server,
		put,
		button,
		press,
		shows,
		title,
		headed,
		closed,
		drawn,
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

test("Delete anyway deletes the newer version, and the bin is off until then", async (t) => {
	const task = await openTask(t);
	await task.shows("Mark done");
	task.put({ summary: "Dinner" });
	await task.press("Delete");
	await task.shows(CHANGED);
	await task.headed("Dinner");
	assert.equal(task.button("Delete")?.disabled, true);
	assert.equal(task.button("Try again"), undefined);
	task.dom.click(task.button("Delete") as Element);
	assert.equal(task.server.stored?.summary, "Dinner");

	await task.press("Delete anyway");
	await task.closed();
	assert.deepEqual(task.writes(), [
		["DELETE", "etag-1"],
		["DELETE", "etag-2"],
	]);
});

test("Try again after a Delete that got no answer uses the task as it is now", async (t) => {
	const task = await openTask(t);
	await task.shows("Mark done");
	task.server.instead = ({ method }) =>
		method === "DELETE" ? lostAnswer() : undefined;
	task.put({ summary: "Dinner" });
	await task.press("Delete");
	await task.shows("Couldn't delete the task");
	await task.dom.queryClient.invalidateQueries();
	await task.headed("Dinner");
	task.server.instead = () => undefined;
	await task.press("Try again");
	await task.closed();
	assert.equal(task.server.stored, undefined);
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
	assert.equal(task.button("Delete")?.disabled, true);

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

for (const [name, status] of [
	["Save", 404],
	["Delete", 404],
	// Changed when it was sent, and gone when it is read again.
	["Save", 412],
] as const) {
	test(`${name} in the form of a task that is gone (${status}) keeps what was typed until Discard mine`, async (t) => {
		const task = await openTask(t);
		await task.dom.waitFor(task.drawn, "the block of the task");
		await task.press("Edit");
		task.dom.type(task.dom.byLabel("Title"), "Lunch");
		task.server.stored = undefined;
		task.server.instead = ({ method }) =>
			method === "GET"
				? undefined
				: Response.json({ message: "Refused" }, { status });
		await task.press(name);
		await task.shows(
			"This task was deleted or moved, so what you typed isn't saved.",
		);
		assert.equal(task.button("Try again"), undefined);
		assert.equal(task.button("Save"), undefined);
		await task.dom.waitFor(() => !task.drawn(), "the block to leave");
		assert.equal(task.title(), "Lunch");

		await task.press("Discard mine");
		await task.closed();
	});
}

/** The form with "Lunch" in it, on a task that turned out to be gone. */
const openGoneForm = async (t: TestContext) => {
	const task = await openTask(t);
	await task.press("Edit");
	task.dom.type(task.dom.byLabel("Title"), "Lunch");
	task.server.stored = undefined;
	await task.press("Save");
	await task.shows("so what you typed isn't saved");
	assert.equal(task.button("Delete")?.disabled, true);
	return task;
};

test("Save as a new task makes one task with what was typed, also when it is pressed twice", async (t) => {
	const task = await openGoneForm(t);
	const save = task.button("Save as a new task") as Element;
	task.dom.click(save);
	task.dom.click(save);
	await task.closed();
	await task.dom.waitFor(task.drawn, "the new task in the calendar");
	assert.deepEqual(
		task.server.added.map(({ summary, due, calendarId }) => [
			summary,
			new Date(due).toISOString(),
			calendarId,
		]),
		[["Lunch", "2026-06-10T12:30:00.000Z", staffingTask.calendarId]],
	);
});

test("a new task that was refused can be tried again", async (t) => {
	const task = await openGoneForm(t);
	task.server.instead = ({ method }) =>
		method === "POST"
			? Response.json({ message: "The title is too long" }, { status: 400 })
			: undefined;
	await task.press("Save as a new task");
	await task.shows("Couldn't save the new task: The title is too long");
	assert.ok(task.dom.byLabel("Title").matches(":enabled"));
	assert.equal(task.title(), "Lunch");

	task.server.instead = () => undefined;
	await task.press("Save as a new task");
	await task.closed();
	assert.equal(task.server.added.length, 1);
});

for (const [what, lose] of [
	["an answer that got lost", () => Promise.reject(new TypeError("fetch"))],
	["a server that fails", lostAnswer],
] as const) {
	test(`a new task has no second try after ${what}, and what was typed stays`, async (t) => {
		const task = await openGoneForm(t);
		// It was saved before the answer went missing.
		task.server.instead = (call) => {
			if (call.method !== "POST") return undefined;
			task.add(call);
			return lose();
		};
		await task.press("Save as a new task");
		await task.shows("This page can't tell if the new task was saved.");
		assert.equal(task.button("Save as a new task"), undefined);
		assert.equal(task.button("Try again"), undefined);
		assert.equal(task.button("Save"), undefined);
		assert.equal(task.button("Delete")?.disabled, true);
		assert.equal(task.title(), "Lunch");
		await task.dom.waitFor(task.drawn, "the new task in the calendar");
		assert.equal(task.server.added.length, 1);

		// What Enter in the title does. It would bring the button back.
		const { length } = task.writes();
		(task.dom.query("form") as HTMLFormElement).requestSubmit();
		await task.dom.wait(50);
		assert.equal(task.writes().length, length);

		await task.press("Discard mine");
		await task.closed();
	});
}

test("an answer that comes after the popup was closed moves nobody", async (t) => {
	const task = await openGoneForm(t);
	let answer = (_response?: undefined) => {};
	task.server.instead = ({ method }) =>
		method === "POST"
			? new Promise<undefined>((resolve) => {
					answer = resolve;
				})
			: undefined;
	await task.press("Save as a new task");
	// Were it gone now, a second press would land on the calendar behind it.
	assert.equal(task.button("Save as a new task")?.disabled, true);
	assert.equal(task.button("Discard mine")?.disabled, true);
	// The popup closes after this, with whatever was typed since the press.
	assert.ok(task.dom.byLabel("Title").matches(":disabled"));
	await task.press("Close");
	await task.closed();
	await task.router.navigate({ to: "/mail" });
	const { href } = task.router.state.location;
	answer();
	await task.dom.waitFor(() => task.server.added.length === 1, "the new task");
	await task.dom.wait(50);
	assert.equal(task.router.state.location.href, href);
});

test("Delete on a task that is gone closes the popup, and it leaves the calendar", async (t) => {
	const task = await openTask(t);
	await task.dom.waitFor(task.drawn, "the block of the task");
	await task.shows("Mark done");
	task.server.stored = undefined;
	await task.press("Delete");
	await task.closed();
	await task.dom.waitFor(() => !task.drawn(), "the block to leave");
});

test("Mark done on a task that is gone says so, and it leaves the calendar", async (t) => {
	const task = await openTask(t);
	await task.dom.waitFor(task.drawn, "the block of the task");
	await task.shows("Mark done");
	task.server.stored = undefined;
	await task.press("Mark done");
	await task.headed("This task was deleted or moved");
	await task.dom.waitFor(() => !task.drawn(), "the block to leave");
	await task.press("Close");
	await task.closed();
});

test("Try again on a refused save sends what the form holds by then", async (t) => {
	const task = await openTask(t);
	task.server.instead = ({ method }) =>
		method === "PATCH" ? lostAnswer() : undefined;
	await task.press("Edit");
	task.dom.type(task.dom.byLabel("Title"), "Lunch");
	const { stored } = task.server;
	await task.press("Save");
	await task.shows("Couldn't save the task");
	assert.equal(task.title(), "Lunch");

	// The server was busy, so it has done nothing yet.
	task.server.stored = stored;
	task.server.instead = () => undefined;
	task.dom.type(task.dom.byLabel("Title"), "Dinner");
	await task.press("Try again");
	await task.dom.waitFor(() => task.title() === undefined, "the form to close");
	assert.equal(task.button("Try again"), undefined);
	assert.deepEqual(task.writes(), [
		["PATCH", "etag-1", "Lunch"],
		["PATCH", "etag-1", "Dinner"],
	]);
});
