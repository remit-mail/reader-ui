/** The open changes of connected calendars, and the answer to one of them. */
import assert from "node:assert/strict";
import { afterEach, describe, it } from "node:test";
import type { RemitImapCalendarSource } from "@remit/api-http-client/types.gen.ts";
import { act, createElement } from "react";
import { createDomHarness, type DomHarness } from "../../test-support/dom";
import { type HttpMock, mockFetch } from "../../test-support/http";
import {
	type CalendarChangeOutcome,
	useOpenCalendarChanges,
	useResolveCalendarChange,
} from "./useCalendarChanges";

const EVENT = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";
const CHANGE = "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb";

let harness: DomHarness;
let http: HttpMock;
let resolve: ReturnType<typeof useResolveCalendarChange>["resolve"];
let summaries: string[];

function Probe() {
	summaries = useOpenCalendarChanges().changes.map(({ summary }) => summary);
	resolve = useResolveCalendarChange().resolve;
	return null;
}

const open = async (
	source: RemitImapCalendarSource,
	answer: () => unknown = () => undefined,
) => {
	http = mockFetch(({ path }) => {
		if (path.endsWith("/change")) return answer();
		if (path.endsWith("/calendar-changes"))
			return { items: [{ calendarObjectId: EVENT, summary: "Swimming" }] };
		return {
			items: [{ calendarId: "cal-1", source, subscriptionEnabled: true }],
		};
	});
	harness = createDomHarness();
	harness.renderApp(createElement(Probe));
	await harness.waitFor(
		() =>
			http.to("/calendars").length > 0 &&
			harness.queryClient.isFetching() === 0,
		"the calendars to be read",
	);
	await harness.wait(10);
};

const keepMine = async () => {
	let outcome: CalendarChangeOutcome | undefined;
	await act(async () => {
		outcome = await resolve({
			calendarObjectId: EVENT,
			changeId: CHANGE,
			keep: "Mine",
		});
	});
	return outcome;
};

const listings = () => http.to("/calendar-changes").length;

afterEach(() => {
	harness.close();
	http.restore();
});

describe("the open changes", () => {
	it("are read for a connected calendar", async () => {
		await open("Connected");
		await harness.waitFor(() => summaries.length > 0, "the changes");
		assert.deepEqual(summaries, ["Swimming"]);
	});

	it("are not asked for without one", async () => {
		await open("Subscribed");
		assert.equal(listings(), 0);
	});
});

describe("an answer to a change", () => {
	it("goes out with the change it is about, and the changes are read again", async () => {
		await open("Connected", () => ({ calendarObjectId: EVENT }));
		await harness.waitFor(() => listings() === 1, "the changes");
		assert.deepEqual(await keepMine(), { kind: "resolved", eventLeft: true });
		assert.deepEqual(http.to(`/calendar-events/${EVENT}/change`)[0]?.body, {
			changeId: CHANGE,
			keep: "Mine",
		});
		await harness.waitFor(() => listings() === 2, "the changes once more");
	});

	it("tells when no event is left", async () => {
		await open("Connected", () => new Response(null, { status: 204 }));
		assert.deepEqual(await keepMine(), { kind: "resolved", eventLeft: false });
	});

	it("tells when a later change took its place, and reads that one", async () => {
		await open("Connected", () =>
			Response.json({ code: "change_replaced", message: "" }, { status: 409 }),
		);
		await harness.waitFor(() => listings() === 1, "the changes");
		assert.deepEqual(await keepMine(), { kind: "replaced" });
		await harness.waitFor(() => listings() === 2, "the changes once more");
	});
});
