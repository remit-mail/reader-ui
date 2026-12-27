/** A task that is saved, ticked or deleted again, or after it changed elsewhere, on a server that keeps to `taskId` and `If-Match`. */
import assert from "node:assert/strict";
import { type TestContext, test } from "node:test";
import type { RemitImapCalendarTaskResponse } from "@remit/api-http-client/types.gen.ts";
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
import { type HttpCall, httpError, mockFetch } from "../../test-support/http";

const ID = staffingTask.calendarTaskId;
const TASK = `/calendar-tasks/${ID}`;
const OTHER_WEEK = STORY_WEEK.replace(/[^/]+$/, "2026-01-07");
const POPUP = `${STORY_WEEK}/task/${ID}`;

const OVERTAKEN = () => httpError(409, "Other changes came in between.");
const LOST = (): never => {
	throw new TypeError("Failed to fetch");
};

/** Opens the app on tasks a small server keeps, and `instead` answers a write first. */
const open = async (
	t: TestContext,
	address: string,
	instead: (call: HttpCall) => unknown = () => undefined,
	beforeListing: () => unknown = () => undefined,
) => {
	const stored = new Map<string, RemitImapCalendarTaskResponse>([
		[ID, staffingTask],
	]);
	let version = 1;
	const write = ({ method, path, headers, body }: HttpCall): unknown => {
		if (path === "/calendar-tasks") {
			const calendarTaskId = String(body?.taskId);
			const task = {
				...staffingTask,
				completed: false,
				...body,
				calendarTaskId,
				etag: `v${++version}`,
			};
			stored.set(calendarTaskId, task);
			return task;
		}
		const id = path.split("/").at(-1) ?? "";
		const before = stored.get(id);
		if (!before) return httpError(404);
		if ((headers["if-match"] ?? before.etag) !== before.etag)
			return httpError(412);
		if (method === "DELETE") {
			stored.delete(id);
			return new Response(null, { status: 204 });
		}
		const task = { ...before, ...body, etag: `v${++version}` };
		stored.set(id, task);
		return task;
	};
	const http = mockFetch(async (call) => {
		const { method, path } = call;
		if (path.startsWith("/calendar-tasks") && method !== "GET")
			return (await instead(call)) ?? write(call);
		if (path === TASK) return stored.get(ID) ?? httpError(404);
		if (path === "/calendar-tasks") {
			await beforeListing();
			return { items: [...stored.values()] };
		}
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
		createMemoryHistory({ initialEntries: [address] }),
	);
	await router.load();
	dom.renderApp(createElement(RouterProvider, { router }));

	const named = (name: string) =>
		dom
			.queryAll("button, [role='tab'], [role='checkbox']")
			.find(
				(node) =>
					(node.getAttribute("aria-label") ?? node.textContent)?.trim() ===
					name,
			);
	const shows = (name: string) =>
		dom.waitFor(() => named(name) !== undefined, name, 10_000);
	const press = async (name: string) => {
		await shows(name);
		dom.click(named(name) as Element);
	};
	return {
		dom,
		go: (to: string) => router.navigate({ to }),
		stored,
		write,
		named,
		shows,
		press,
		writes: () =>
			http.calls.filter(
				({ method, path }) =>
					path.startsWith("/calendar-tasks") && method !== "GET",
			),
	};
};

const sent = ({ method, path, headers, body }: HttpCall) => ({
	method,
	path,
	ifMatch: headers["if-match"],
	body,
});

test("a new task that is saved again after a lost answer stays one task", async (t) => {
	let isLosing = true;
	const app = await open(t, STORY_WEEK, (call) => {
		if (!isLosing) return undefined;
		app.write(call);
		return LOST();
	});
	const type = async (title: string) => {
		await app.press("New event");
		await app.press("Task");
		app.dom.type(app.dom.byLabel("Title"), title);
	};
	const closed = () =>
		app.dom.waitFor(() => app.named("Save") === undefined, "the form to close");

	await type("Pack");
	await app.press("Save");
	await app.shows("Try again");
	isLosing = false;
	app.dom.type(app.dom.byLabel("Title"), "Pack socks");
	await app.press("Try again");
	await closed();
	await type("Water the plants");
	await app.press("Save");
	await closed();

	const [first, second, next] = app
		.writes()
		.map(({ body }) => String(body?.taskId));
	assert.match(first, /^[0-9a-f]{32}$/);
	assert.equal(second, first);
	assert.notEqual(next, first);
	assert.deepEqual(
		[...app.stored.values()].map(({ summary }) => summary),
		[staffingTask.summary, "Pack socks", "Water the plants"],
	);
});

const TITLE = 'input[aria-label="Title"]';

type App = Awaited<ReturnType<typeof open>>;

const PRESSES: Record<
	string,
	{
		address: string;
		act: (app: App) => Promise<void>;
		isDone: (app: App) => boolean;
	}
> = {
	"a new task": {
		address: STORY_WEEK,
		act: async ({ press, dom }) => {
			await press("New event");
			await press("Task");
			dom.type(dom.byLabel("Title"), "Pack");
			await press("Save");
		},
		isDone: ({ dom }) => dom.query(TITLE) === null,
	},
	"a changed task": {
		address: POPUP,
		act: async ({ press, dom }) => {
			await press("Edit");
			dom.type(dom.byLabel("Title"), "Dinner");
			await press("Save");
		},
		isDone: ({ dom }) => dom.query(TITLE) === null,
	},
	"a tick": {
		address: POPUP,
		act: ({ press }) => press("Mark done"),
		isDone: ({ named }) => named("Mark not done") !== undefined,
	},
	"a delete": {
		address: POPUP,
		act: ({ press }) => press("Delete"),
		isDone: ({ named }) => named("Delete") === undefined,
	},
};

for (const [what, { address, act, isDone }] of Object.entries(PRESSES))
	test(`${what} that gets a 409 is sent again, and says nothing`, async (t) => {
		let refusals = 2;
		const app = await open(t, address, () =>
			refusals-- > 0 ? OVERTAKEN() : undefined,
		);
		await act(app);
		await app.dom.waitFor(
			() => app.writes().length > 2 && isDone(app),
			"it to be saved",
		);
		const [first, ...again] = app.writes().map(sent);
		assert.deepEqual(again, [first, first]);
	});

for (const what of ["a changed task", "a tick", "a delete"])
	test(`${what} goes through when the task changed elsewhere`, async (t) => {
		const { address, act, isDone } = PRESSES[what];
		const app = await open(t, address);
		await app.shows("Edit");
		app.stored.set(ID, {
			...staffingTask,
			summary: "Renamed",
			etag: "elsewhere",
		});
		await act(app);
		await app.dom.waitFor(() => isDone(app), "it to be saved");
		assert.equal(app.writes().length, 1);
		const now = app.stored.get(ID);
		assert.deepEqual(
			now && [now.summary, now.completed],
			{
				"a changed task": ["Dinner", false],
				"a tick": ["Renamed", true],
				"a delete": undefined,
			}[what],
		);
	});

test("what was typed stays, with the error, when the task was deleted elsewhere", async (t) => {
	const app = await open(t, POPUP);
	await app.press("Edit");
	app.dom.type(app.dom.byLabel("Title"), "Dinner");
	app.stored.delete(ID);
	await app.press("Save");
	await app.shows("Try again");
	assert.ok(app.dom.text().includes("Couldn't save the task"));
	assert.equal(app.dom.query<HTMLInputElement>(TITLE)?.value, "Dinner");
});

test("a task that gets a 409 each time is sent four times, and then says so", async (t) => {
	const app = await open(t, POPUP, OVERTAKEN);
	await app.press("Mark done");
	await app.shows("Try again");
	assert.equal(app.writes().length, 4);
});

/** Holds back each answer until the test lets it go, and counts the ones that wait. */
const gate = () => {
	const waiting: (() => void)[] = [];
	return {
		waiting,
		hold: () =>
			new Promise<undefined>((resolve) => {
				waiting.push(() => resolve(undefined));
			}),
	};
};

const ticksOf = (app: App) => app.writes().map(({ body }) => body?.completed);
const TICK = staffingTask.summary;
const TICK_FAILED = "Couldn't save this task";

test("the last of quick ticks counts, one goes out at a time, and none is refused", async (t) => {
	const { waiting, hold } = gate();
	const app = await open(t, STORY_WEEK, hold);
	const answer = async () => {
		await app.dom.waitFor(() => waiting.length > 0, "a tick on its way");
		waiting.shift()?.();
	};
	await app.press(TICK);
	await app.press(TICK);
	await app.dom.waitFor(() => waiting.length > 0, "the first tick");
	assert.deepEqual(ticksOf(app), [true]);
	await answer();
	await answer();
	await app.dom.waitFor(() => app.stored.get(ID)?.completed === false, "off");
	await app.press(TICK);
	await answer();
	await app.dom.waitFor(() => app.stored.get(ID)?.completed === true, "on");

	assert.deepEqual(ticksOf(app), [true, false, true]);
	assert.ok(!app.dom.text().includes(TICK_FAILED));
});

test("the next tick goes over the last answer, before the calendar is read again", async (t) => {
	let isHeld = false;
	const app = await open(t, STORY_WEEK, undefined, () =>
		isHeld ? new Promise(() => {}) : undefined,
	);
	await app.shows(TICK);
	isHeld = true;
	const presses = [true, false, true, false];
	for (const isOn of presses) {
		await app.press(TICK);
		await app.dom.waitFor(
			() => app.stored.get(ID)?.completed === isOn,
			"the tick",
		);
	}
	assert.deepEqual(ticksOf(app), presses);
	assert.ok(!app.dom.text().includes(TICK_FAILED));
});

test("Try again on a tick sends what was pressed last, over the last version", async (t) => {
	let isRefusing = false;
	const { waiting, hold } = gate();
	const app = await open(t, STORY_WEEK, async () => {
		if (isRefusing) return httpError(503);
		await hold();
	});
	await app.press(TICK);
	await app.press(TICK);
	await app.dom.waitFor(() => waiting.length > 0, "the first tick");
	isRefusing = true;
	waiting.shift()?.();
	await app.dom.waitFor(() => app.dom.text().includes(TICK_FAILED), "refusal");
	isRefusing = false;
	await app.press("Try again");
	await app.dom.waitFor(() => waiting.length > 0, "the next try");
	waiting.shift()?.();
	await app.dom.waitFor(() => app.stored.get(ID)?.completed === false, "off");
	assert.deepEqual(ticksOf(app), [true, false, false]);
});

test("Try again on a tick goes over what was read since it failed", async (t) => {
	let isRefusing = true;
	const app = await open(t, STORY_WEEK, () =>
		isRefusing ? httpError(503) : undefined,
	);
	await app.press(TICK);
	await app.shows("Try again");
	isRefusing = false;
	const renamed = { ...staffingTask, summary: "Renamed", etag: "elsewhere" };
	app.stored.set(ID, renamed);
	void app.dom.queryClient.invalidateQueries();
	await app.shows("Renamed");
	await app.press("Try again");
	await app.dom.waitFor(() => app.stored.get(ID)?.completed === true, "on");
	assert.ok(!app.dom.text().includes(TICK_FAILED));
});

/** Fails a tick and lets go of its week, the way an unused read goes after a while. */
const failAndLeave = async (t: TestContext) => {
	const server = { isRefusing: true };
	const app = await open(t, STORY_WEEK, () =>
		server.isRefusing ? httpError(503) : undefined,
	);
	await app.press(TICK);
	await app.shows("Try again");
	await app.go(OTHER_WEEK);
	app.dom.queryClient.removeQueries({ type: "inactive" });
	return { app, server };
};

test("Try again on a tick is sent when its week was let go, each time", async (t) => {
	const { app, server } = await failAndLeave(t);
	await app.press("Try again");
	await app.dom.waitFor(() => app.writes().length === 2, "the second try");
	server.isRefusing = false;
	await app.press("Try again");
	await app.dom.waitFor(() => app.stored.get(ID)?.completed === true, "on");
	assert.deepEqual(ticksOf(app), [true, true, true]);
	assert.ok(!app.dom.text().includes(TICK_FAILED));
});

test("Try again on a tick of a task that is gone says that it isn't saved", async (t) => {
	const { app, server } = await failAndLeave(t);
	server.isRefusing = false;
	app.stored.delete(ID);
	await app.press("Try again");
	await app.dom.waitFor(() => app.writes().length === 2, "the second try");
	await app.dom.waitFor(() => app.dom.text().includes(TICK_FAILED), "why not");
});

for (const [what, button] of [
	["on the calendar", TICK],
	["in the popup", "Mark done"],
])
	test(`a newer press ${what} takes down the Try again of an older one, also before it is saved`, async (t) => {
		let isRefusing = true;
		const { waiting, hold } = gate();
		const app = await open(t, POPUP, () =>
			isRefusing ? httpError(503) : hold(),
		);
		await app.press(TICK);
		await app.shows("Try again");
		isRefusing = false;
		await app.press(button);
		await app.dom.waitFor(() => waiting.length > 0, "the newer press");
		assert.ok(!app.named("Try again"));
		waiting.shift()?.();
		await app.shows("Mark not done");
		assert.ok(!app.dom.text().includes(TICK_FAILED));
	});

test("deleting a task takes down the Try again of its tick", async (t) => {
	let isRefusing = true;
	const app = await open(t, POPUP, () =>
		isRefusing ? httpError(503) : undefined,
	);
	await app.press(TICK);
	await app.shows("Try again");
	isRefusing = false;
	await app.press("Delete");
	await app.dom.waitFor(() => app.named("Delete") === undefined, "the delete");
	assert.ok(!app.named("Try again"));
});

test("the last press counts when the calendar was left before the first was saved", async (t) => {
	const { waiting, hold } = gate();
	const app = await open(t, STORY_WEEK, hold);
	await app.press(TICK);
	await app.dom.waitFor(() => waiting.length > 0, "the first tick");
	await app.go("/settings");
	await app.dom.waitFor(() => app.named(TICK) === undefined, "settings");
	await app.go(STORY_WEEK);
	await app.press(TICK);
	assert.equal(waiting.length, 1);
	waiting.shift()?.();
	await app.dom.waitFor(() => waiting.length > 0, "the last press");
	waiting.shift()?.();
	await app.dom.waitFor(() => app.stored.get(ID)?.completed === false, "off");
	assert.deepEqual(ticksOf(app), [true, false]);
	assert.ok(!app.dom.text().includes(TICK_FAILED));
});
