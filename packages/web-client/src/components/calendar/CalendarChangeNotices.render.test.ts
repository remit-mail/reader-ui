import assert from "node:assert/strict";
import { afterEach, beforeEach, describe, it, mock } from "node:test";
import { calendarEventOperationsListCalendarEventsOptions } from "@remit/api-http-client/@tanstack/react-query.gen.ts";
import type { RemitImapOpenCalendarChange } from "@remit/api-http-client/types.gen.ts";
import { focusManager, useQuery } from "@tanstack/react-query";
import { act, createElement, Fragment } from "react";
import { useCalendarWrites } from "../../hooks/calendar";
import {
	deletePutBack,
	onItsWay,
	putBack,
} from "../../mocks/story-frame/calendar-changes";
import { createShellQueryClient } from "../../shell/query-client";
import { createDomHarness, type DomHarness } from "../../test-support/dom";
import { type HttpMock, httpError, mockFetch } from "../../test-support/http";
import "../../lib/client";
import { CalendarChangeNotices } from "./CalendarChangeNotices";

const NOT_SAVED = "Couldn't save this event";
const NOT_DELETED = "Couldn't delete this event";

let harness: DomHarness;
let http: HttpMock;
let changes: RemitImapOpenCalendarChange[];
let writes: ReturnType<typeof useCalendarWrites>;
let isOldServer: boolean;

/** A screen that shows events and changes them. */
function Screen() {
	writes = useCalendarWrites();
	useQuery(
		calendarEventOperationsListCalendarEventsOptions({
			query: { from: "2026-06-08", to: "2026-06-15" },
		}),
	);
	return null;
}

/** Lets the clock run in steps, so every read in between gets its answer. */
const tick = async (ms: number) => {
	for (let left = ms; left >= 0; left -= 1_000) {
		await act(async () => mock.timers.tick(Math.min(left, 1_000)));
		for (let turn = 0; turn < 5; turn += 1) {
			await harness.flush();
			await act(async () => mock.timers.tick(0));
		}
	}
};

const open = async () => {
	harness = createDomHarness({ queryClient: createShellQueryClient(false) });
	harness.renderApp(
		createElement(
			Fragment,
			null,
			createElement(CalendarChangeNotices),
			createElement(Screen),
		),
	);
	await tick(0);
};

const reads = () => http.to("/calendar-changes").length;
const eventReads = () =>
	http.to("/calendar-events").filter(({ method }) => method === "GET").length;
const shows = (text: string) => harness.text().includes(text);
const comeBack = async () => {
	focusManager.setFocused(false);
	focusManager.setFocused(true);
	await tick(0);
};

beforeEach(() => {
	mock.timers.enable({ apis: ["setTimeout", "setInterval"] });
	changes = [];
	isOldServer = false;
	http = mockFetch(({ path }) => {
		if (!path.endsWith("/calendar-changes")) return { items: [], sends: [] };
		return isOldServer ? httpError(404, "Not Found") : { items: changes };
	});
});

afterEach(() => {
	harness.close();
	http.restore();
	mock.timers.reset();
	focusManager.setFocused(undefined);
	localStorage.clear();
});

describe("a change that was put back", () => {
	it("is said after a change, with the event as it is again", async () => {
		await open();
		changes = [onItsWay];
		await act(async () => {
			await writes.updateEvent(
				{
					calendarObjectId: onItsWay.calendarObjectId,
					calendarId: onItsWay.calendarId,
					recurrenceId: "",
					etag: "etag-1",
				},
				{ summary: "Roadmap review" },
			);
		});
		await tick(5_000);
		assert.ok(!shows(NOT_SAVED));

		const before = eventReads();
		changes = [putBack];
		await tick(5_000);
		assert.ok(shows(NOT_SAVED));
		assert.ok(shows("Roadmap review, Jun 10: Google didn't answer."));
		assert.equal(eventReads(), before + 1);
		assert.ok(!shows("Report an issue"));
		assert.ok(!shows("Try again"));

		const settled = reads();
		await tick(30_000);
		assert.equal(reads(), settled, "nothing is on its way any more");
	});

	it("is said when the app was closed in between, once on this device", async () => {
		changes = [putBack, deletePutBack];
		await open();
		assert.ok(shows(NOT_DELETED));
		harness.click(harness.byLabel("Dismiss"));
		assert.ok(shows(NOT_SAVED));
		harness.close();

		await open();
		assert.ok(!shows(NOT_DELETED));
		assert.ok(shows(NOT_SAVED));
	});

	it("goes when the event is changed again, and is said again when that fails too", async () => {
		changes = [putBack];
		await open();
		harness.click(harness.byLabel("Dismiss"));
		const again = { ...putBack.change, changeId: "change-again" };
		changes = [{ ...putBack, change: again }];
		await comeBack();
		assert.ok(shows(NOT_SAVED));
		changes = [onItsWay];
		await comeBack();
		assert.ok(!shows(NOT_SAVED));
	});

	it("is nothing that a server without the list can say", async () => {
		isOldServer = true;
		await open();
		await tick(30_000);
		assert.equal(reads(), 1);
		assert.equal(harness.text(), "");
	});
});
