/** When a subscribed or connected calendar is read again, and how what it found gets on screen. */
import assert from "node:assert/strict";
import { afterEach, beforeEach, describe, it, mock } from "node:test";
import type {
	RemitImapAccountResponse,
	RemitImapCalendarResponse,
} from "@remit/api-http-client/types.gen.ts";
import { focusManager } from "@tanstack/react-query";
import { act, createElement, type ReactElement } from "react";
import { NetworkError } from "../../lib/network-error";
import { ACCOUNT, calendarOnly } from "../../mocks/story-frame/sign-in-world";
import { createDomHarness, type DomHarness } from "../../test-support/dom";
import { type HttpMock, httpError, mockFetch } from "../../test-support/http";
import { type CalendarData, useCalendarData } from "../useCalendarData";
import { useCalendarEvent } from "./useCalendarEvent";
import {
	CALENDAR_READ_POLL_INTERVAL,
	CALENDAR_READ_WAIT,
	CALENDAR_REFRESH_INTERVAL,
	useCalendarRefresh,
} from "./useCalendarRefresh";

const CLUB = "11111111-1111-4111-8111-111111111111";
const OWN = "22222222-2222-4222-8222-222222222222";

let harness: DomHarness;
let http: HttpMock;
let data: CalendarData | undefined;
let club: Partial<RemitImapCalendarResponse>;
let title: string;
let added: Partial<RemitImapCalendarResponse>[];
let accounts: RemitImapAccountResponse[];
let answerEvents: () => Promise<void> | Response | void;
let answerRefresh: () => { requestedAt: number };

function Screen() {
	useCalendarRefresh({ staysCurrent: true });
	data = useCalendarData({
		view: "week",
		date: "2026-06-10",
		calendarIds: [],
		staysCurrent: true,
	});
	return null;
}

function BesideMail() {
	useCalendarRefresh({ staysCurrent: false });
	return null;
}

function Editor({ calendarId }: { calendarId: string }) {
	useCalendarEvent("obj-1", calendarId);
	return null;
}

const asks = () => http.to("/calendars/refresh").length;
const listings = () => http.to("/calendars").length;
const weeks = () =>
	http
		.to("/calendar-events")
		.filter(({ url }) => url.includes("from=2026-06-08")).length;
const drawn = () => data?.events.map((event) => event.title);
const pass = (ms: number) => act(async () => mock.timers.tick(ms));
/** Every answer is in and drawn, the one to the last request for a read included. */
const settled = async (what: string, asked: number) => {
	await harness.waitFor(
		() => asks() === asked && harness.queryClient.isFetching() === 0,
		what,
	);
	await harness.wait(10);
};

const open = async (surface: ReactElement = createElement(Screen)) => {
	harness.renderApp(surface);
	await harness.waitFor(() => listings() > 0, "the listing to be asked for");
};

beforeEach(() => {
	mock.timers.enable({ apis: ["setInterval"] });
	club = {
		source: "Subscribed",
		subscriptionEnabled: true,
		subscriptionCheckedAt: 1,
		syncSequence: 1,
	};
	title = "Training";
	added = [];
	accounts = [];
	answerEvents = () => {};
	answerRefresh = () => ({ requestedAt: 100 });
	http = mockFetch(async ({ path }) => {
		if (path.endsWith("/config")) return { accounts };
		if (path.endsWith("/calendars/refresh")) return answerRefresh();
		if (path.endsWith("/calendars"))
			return {
				items: [
					{
						calendarId: CLUB,
						displayName: "Club",
						color: "Cal1",
						componentSet: "VeventOnly",
						timezone: "Europe/Amsterdam",
						...club,
					},
					...added,
				],
			};
		if (!path.endsWith("/calendar-events")) return { items: [] };
		const items = [
			{
				calendarId: CLUB,
				calendarObjectId: "obj-1",
				recurrenceId: "",
				summary: title,
				start: "2026-06-10T10:00:00+02:00",
				end: "2026-06-10T11:00:00+02:00",
				allDay: false,
				status: "Confirmed",
				transparency: "Opaque",
			},
		];
		return (await answerEvents()) ?? { items };
	});
	harness = createDomHarness();
});

afterEach(() => {
	harness.close();
	http.restore();
	mock.timers.reset();
	focusManager.setFocused(undefined);
	data = undefined;
});

describe("a calendar somebody looks at", () => {
	for (const source of ["Subscribed", "Connected"] as const)
		it(`shows a change once the ${source} calendar was read, and then stops looking for it`, async () => {
			club = { ...club, source };
			await open();
			await settled("the calendar to open", 1);
			assert.deepEqual(drawn(), ["Training"]);

			await pass(CALENDAR_READ_POLL_INTERVAL);
			await settled("a look before it was read", 1);
			assert.equal(weeks(), 1, "nothing changed yet");

			title = "Training, moved";
			club = { ...club, subscriptionCheckedAt: 100, syncSequence: 2 };
			await pass(CALENDAR_READ_POLL_INTERVAL);
			await harness.waitFor(
				() => drawn()?.[0] === "Training, moved",
				"the change to show",
			);
			await settled("the read to end", 1);

			const looked = listings();
			await pass(CALENDAR_READ_POLL_INTERVAL);
			assert.equal(listings(), looked);
		});

	it("brings in the calendars of an account that just signed in", async () => {
		club = { source: "Default", syncSequence: 1 };
		accounts = [calendarOnly()];
		await open();
		await settled("the calendar to open", 1);
		await pass(CALENDAR_READ_POLL_INTERVAL);
		await settled("a look before there are any", 1);

		const google = {
			calendarId: "google",
			displayName: "Alice",
			source: "Connected",
			accountId: ACCOUNT,
			subscriptionEnabled: true,
		} as const;
		added = [{ ...google, subscriptionCheckedAt: 0, syncSequence: 0 }];
		await pass(CALENDAR_READ_POLL_INTERVAL);
		await harness.waitFor(() => data?.calendars.length === 2, "the calendar");
		await settled("the calendar without its events", 1);

		title = "Dentist";
		added = [{ ...google, subscriptionCheckedAt: 100, syncSequence: 1 }];
		await pass(CALENDAR_READ_POLL_INTERVAL);
		await harness.waitFor(() => drawn()?.[0] === "Dentist", "its events");
		await settled("the read to end", 1);
		const looked = listings();
		await pass(CALENDAR_READ_POLL_INTERVAL);
		assert.equal(listings(), looked);
	});

	it("asks again while it is visible, and leaves its events when nothing changed", async () => {
		club = { ...club, subscriptionCheckedAt: 100 };
		await open();
		await settled("the calendar to open", 1);
		await pass(CALENDAR_REFRESH_INTERVAL);
		await settled("the second request", 2);
		assert.equal(weeks(), 1);
	});

	// The clock of `waitFor` stands still here, so the test needs an end of its own.
	it("stops waiting for a read that was cut off, until it asks again", {
		timeout: 10_000,
	}, async () => {
		mock.timers.reset();
		mock.timers.enable({ apis: ["setInterval", "Date"], now: Date.now() });
		let requestedAt = 100;
		answerRefresh = () => ({ requestedAt: requestedAt++ });
		await open();
		await settled("the calendar to open", 1);
		const poll = async (times: number, asked: number) => {
			for (let i = 0; i < times; i++) {
				await pass(CALENDAR_READ_POLL_INTERVAL);
				await settled("a look at the listing", asked);
			}
		};
		await poll(CALENDAR_READ_WAIT / CALENDAR_READ_POLL_INTERVAL, 1);
		const waited = listings();
		await poll(3, 1);
		assert.equal(listings(), waited);

		await pass(CALENDAR_REFRESH_INTERVAL);
		await settled("the second request", 2);
		const asked = listings();
		await poll(1, 2);
		assert.equal(listings(), asked + 1);
	});

	it("tries again at once for a change it could not read", async () => {
		await open();
		await settled("the calendar to open", 1);

		title = "Training, moved";
		club = { ...club, subscriptionCheckedAt: 100, syncSequence: 2 };
		answerEvents = () => {
			answerEvents = () => {};
			throw new NetworkError("offline");
		};
		await pass(CALENDAR_READ_POLL_INTERVAL);
		await harness.waitFor(
			() => drawn()?.[0] === "Training, moved",
			"the change to show",
			5_000,
		);
		assert.equal(asks(), 1);
	});

	it("leaves a refused read for the next minute", async () => {
		await open();
		await settled("the calendar to open", 1);

		title = "Training, moved";
		club = { ...club, subscriptionCheckedAt: 100, syncSequence: 2 };
		answerEvents = () => httpError(429);
		await pass(CALENDAR_READ_POLL_INTERVAL);
		await settled("the read that is refused", 1);
		assert.equal(weeks(), 2);
		assert.deepEqual(drawn(), ["Training"]);

		answerEvents = () => {};
		await pass(CALENDAR_REFRESH_INTERVAL);
		await settled("the second request", 2);
		assert.deepEqual(drawn(), ["Training, moved"]);
	});

	it("asks for an open event again only when its calendar changed", async () => {
		harness.renderApp(
			createElement(
				"div",
				null,
				createElement(Screen),
				createElement(Editor, { calendarId: CLUB }),
				createElement(Editor, { calendarId: OWN }),
			),
		);
		await settled("the calendar to open", 1);
		const reads = (calendarId: string) =>
			http
				.to("/calendar-events/obj-1")
				.filter(({ url }) => url.includes(calendarId)).length;
		assert.deepEqual([reads(CLUB), reads(OWN)], [1, 1]);

		club = { ...club, subscriptionCheckedAt: 100, syncSequence: 2 };
		await pass(CALENDAR_READ_POLL_INTERVAL);
		await settled("the change to be read", 1);
		assert.deepEqual([reads(CLUB), reads(OWN)], [2, 1]);
	});

	it("doesn't settle for a first answer from before the change", async () => {
		let letGo = () => {};
		answerEvents = () =>
			new Promise((resolve) => {
				letGo = resolve;
			});
		await open();
		await harness.waitFor(
			() =>
				harness.queryClient.getQueryData(["refresh-calendars"]) !== undefined,
			"the answer to the request for a read",
		);
		await harness.wait(10);
		const answerLate = letGo;
		answerEvents = () => {};
		title = "Training, moved";
		club = { ...club, subscriptionCheckedAt: 100, syncSequence: 2 };
		await pass(CALENDAR_READ_POLL_INTERVAL);
		await harness.waitFor(
			() => drawn()?.[0] === "Training, moved",
			"the change to show",
		);
		answerLate();
		await harness.flush();
		assert.deepEqual(drawn(), ["Training, moved"]);
	});
});

describe("a calendar that needs no reading", () => {
	it("asks for nothing while it is hidden, and at once when it is looked at", async () => {
		focusManager.setFocused(false);
		await open();
		await settled("the calendar to open", 0);
		await pass(CALENDAR_REFRESH_INTERVAL);
		assert.equal(asks(), 0, "opened out of sight");

		await act(async () => focusManager.setFocused(true));
		await settled("the first look", 1);

		await act(async () => focusManager.setFocused(false));
		const looked = listings();
		await pass(CALENDAR_REFRESH_INTERVAL);
		assert.equal(asks(), 1);
		assert.equal(listings(), looked, "nor does it wait for the read");
	});

	it("shows a calendar from another device to somebody who comes back", async () => {
		club = { syncSequence: 1, source: "UserCreated" };
		await open();
		await settled("the calendar to open", 0);
		await act(async () => focusManager.setFocused(false));

		added = [
			{ calendarId: "added", displayName: "Rowing", source: "Subscribed" },
		];
		title = "Regatta";
		await act(async () => focusManager.setFocused(true));
		await harness.waitFor(
			() => data?.calendars.length === 2 && drawn()?.[0] === "Regatta",
			"the calendar and its events",
		);
	});

	for (const [who, calendar] of Object.entries({
		"without a subscription": { source: "UserCreated" },
		"with a paused one": { source: "Subscribed", subscriptionEnabled: false },
		"with a connected one that is off": {
			source: "Connected",
			subscriptionEnabled: false,
		},
	} as const))
		it(`asks for nothing for somebody ${who}`, async () => {
			club = { syncSequence: 1, ...calendar };
			await open();
			await settled("the calendar to open", 0);
			await pass(CALENDAR_REFRESH_INTERVAL);
			assert.equal(asks(), 0);
		});
});

describe("events beside a mail", () => {
	it("asks once for as long as they are looked at", async () => {
		club = { ...club, subscriptionCheckedAt: 100 };
		await open(createElement(BesideMail));
		await settled("the events to open", 1);
		await pass(CALENDAR_REFRESH_INTERVAL);
		await settled("a minute", 1);

		await open(createElement(BesideMail, { key: "next mail" }));
		await settled("the next mail", 1);
	});
});
