/**
 * The invitation beside the open message, answered through the API (#1277).
 *
 * Drives the real chain: `useIntelligenceCalendar` reads the message's
 * suggestions and the calendars, the real `IntelligencePanel` draws the card,
 * and a press sends the request the server acts on. What is asserted is the
 * request that left and what the card says after the server answered — a card
 * that moves on its own before the answer is the thing this rules out.
 */
import assert from "node:assert/strict";
import { afterEach, describe, it } from "node:test";
import type {
	RemitImapCalendarResponse,
	RemitImapCalendarSuggestionResponse,
} from "@remit/api-http-client/types.gen.ts";
import { type IntelligenceData, IntelligencePanel } from "@remit/ui";
import {
	type AnyRouter,
	createMemoryHistory,
	createRootRoute,
	createRoute,
	createRouter,
	RouterProvider,
} from "@tanstack/react-router";
import { createElement } from "react";
import { formatInstantClock } from "../lib/calendar-format";
import { useOpenThread } from "../routing";
import { createDomHarness, type DomHarness } from "../test-support/dom";
import { makeThreadMessage } from "../test-support/fixtures";
import {
	type HttpCall,
	type HttpMock,
	httpError,
	mockFetch,
} from "../test-support/http";
import { threadRouter } from "../test-support/thread-router";
import { deviceTimeZone, isoAt, isoOnClock } from "./calendar";
import { useIntelligenceCalendar } from "./useIntelligenceCalendar";

const CALENDAR = "11111111-1111-4111-8111-111111111111";
const SUGGESTION = "22222222-2222-4222-8222-222222222222";

const thread = makeThreadMessage({ messageId: "msg-1" });

const sender: IntelligenceData = {
	sender: {
		name: "Organizer",
		email: "organizer@example.test",
		trust: "wellknown",
		firstSeenLabel: "Jan 2025",
	},
	category: { value: "personal" },
	spamAction: "reportSpam",
};

const calendars = [
	{
		calendarId: CALENDAR,
		accountConfigId: "cfg-1",
		urlSegment: "default",
		displayName: "Personal",
		color: "Cal2",
		componentSet: "VeventOnly",
		source: "Default",
		timezone: "Europe/Amsterdam",
		syncSequence: 1,
		accountId: "",
		remoteCalendarId: "",
		readOnly: false,
		subscriptionUrl: "",
		subscriptionEnabled: false,
		subscriptionCheckedAt: 0,
		subscriptionFetchedAt: 0,
		subscriptionError: "",
		createdAt: 0,
		updatedAt: 0,
	},
] satisfies RemitImapCalendarResponse[];

const invitation = (
	state: RemitImapCalendarSuggestionResponse["state"],
): RemitImapCalendarSuggestionResponse => ({
	suggestionId: SUGGESTION,
	accountConfigId: "cfg-1",
	messageId: "msg-1",
	bodyPartId: "part-1",
	icalUid: "uid-1",
	sequence: 0,
	method: "Request",
	source: "IcalendarPart",
	state,
	summary: "Quarterly review",
	dtStart: "2026-09-01T08:00:00+00:00",
	dtEnd: "2026-09-01T09:00:00+00:00",
	endsAtUtc: "2026-09-01T09:00:00Z",
	allDay: false,
	location: "",
	organizer: "organizer@example.test",
	zoneCertainty: "Explicit",
	acceptedCalendarObjectId: "",
	supersededByMessageId: "",
	supersededByThreadId: "",
	createdAt: 0,
	updatedAt: 0,
	answerOvertakenBy: "None",
});

const Harness = () => {
	const calendar = useIntelligenceCalendar(thread, undefined, useOpenThread());
	return createElement(IntelligencePanel, {
		data: sender,
		calendar: calendar.surface,
		tab: calendar.tab,
		onTabChange: calendar.onTabChange,
	});
};

let harness: DomHarness | undefined;
let http: HttpMock | undefined;

afterEach(() => {
	harness?.close();
	harness = undefined;
	http?.restore();
	http = undefined;
});

/**
 * A server holding one pending invitation. `answer` decides what an answer
 * does: the state it moves the suggestion to, or a refusal to send back.
 */
const server = (
	answer: (
		call: HttpCall,
	) => RemitImapCalendarSuggestionResponse["state"] | Response,
) => {
	let state: RemitImapCalendarSuggestionResponse["state"] = "Pending";
	return (call: HttpCall): unknown => {
		if (call.path.endsWith("/calendars")) return { items: calendars };
		if (call.path.endsWith("/messages/msg-1/calendar-suggestions"))
			return { items: [invitation(state)] };
		if (
			call.method === "POST" &&
			call.path.includes("/calendar-suggestions/")
		) {
			const next = answer(call);
			if (next instanceof Response) return next;
			state = next;
			return invitation(state);
		}
		return { items: [], accounts: [] };
	};
};

const mount = async (
	respond: (call: HttpCall) => unknown,
): Promise<AnyRouter> => {
	http = mockFetch(respond);
	harness = createDomHarness();
	const router = threadRouter(Harness, "/mail/inbox/thread-1/msg-1");
	await router.load();
	harness.renderApp(createElement(RouterProvider, { router }));
	await harness.waitFor(
		() => harness?.text().includes("Quarterly review") === true,
		"the invitation to be drawn",
	);
	return router;
};

const press = (label: string) => {
	if (!harness) throw new Error("not mounted");
	harness.click(harness.byText("button", label));
};

describe("the invitation beside the open message", () => {
	it("opens on the calendar tab while an invitation waits", async () => {
		await mount(server(() => "Accepted"));
		assert.match(
			harness?.text() ?? "",
			/Invitation from organizer@example\.test/,
		);
		assert.match(harness?.text() ?? "", /Add to calendar/);
	});

	it("adds it to the default calendar, and says so once the server has", async () => {
		await mount(server(() => "Accepted"));
		press("Add to calendar");

		await harness?.waitFor(
			() => harness?.text().includes("On your calendar") === true,
			"the card to read back the accepted state",
		);
		const accepted =
			http?.to(`/calendar-suggestions/${SUGGESTION}/accept`) ?? [];
		assert.equal(accepted.length, 1);
		assert.deepEqual(accepted[0].body, { calendarId: CALENDAR });
	});

	it("states a refused answer where it was pressed, and leaves the button live", async () => {
		await mount(
			server(() => httpError(400, "The calendar it was going into is gone.")),
		);
		press("Add to calendar");

		await harness?.waitFor(
			() =>
				harness?.text().includes("Couldn't add this to your calendar") === true,
			"the refusal to be stated",
		);
		const alert = harness?.query('[role="alert"]');
		assert.ok(alert, "a refusal is an alert, not a quiet line");
		const button = harness?.byText("button", "Add to calendar") as
			| HTMLButtonElement
			| undefined;
		assert.equal(button?.disabled, false);
	});

	it("keeps declining live when the calendars cannot be read, and says why adding waits", async () => {
		const answering = server(() => "Declined");
		await mount((call) =>
			call.path.endsWith("/calendars") ? httpError(500) : answering(call),
		);
		await harness?.waitFor(
			() => harness?.text().includes("Couldn't read your calendars") === true,
			"the calendar read failure to be stated",
		);
		const add = harness?.byText("button", "Add to calendar") as
			| HTMLButtonElement
			| undefined;
		assert.equal(add?.disabled, true);
		assert.ok(harness?.query('a[href*="github.com"]'), "a report link");

		press("Decline");
		await harness?.waitFor(
			() => harness?.text().includes("You declined") === true,
			"the decline to land without a calendar",
		);
	});

	it("doesn't call the time free when the calendars couldn't be checked", async () => {
		const answering = server(() => "Accepted");
		await mount((call) =>
			call.path.endsWith("/calendar-free-busy")
				? httpError(500)
				: answering(call),
		);
		await harness?.waitFor(
			() => harness?.text().includes("Couldn't check your calendars") === true,
			"the failed check to be stated",
		);
		press("Add to calendar");
		await harness?.waitFor(
			() => harness?.text().includes("On your calendar") === true,
			"the card to read back the accepted state",
		);
		assert.doesNotMatch(harness?.text() ?? "", /Nothing else is booked/);
	});

	it("checks an invitation over two days on both of them", async () => {
		const second = isoAt("2026-09-02", "15:00");
		await mount(({ path, url }) => {
			if (path.endsWith("/calendars")) return { items: calendars };
			if (path.endsWith("/calendar-suggestions"))
				return {
					items: [
						{
							...invitation("Pending"),
							dtStart: isoAt("2026-09-01", "10:00"),
							dtEnd: isoAt("2026-09-02", "17:00"),
						},
					],
				};
			const asked = new URL(url, "http://localhost").searchParams;
			if (
				path.endsWith("/calendar-free-busy") &&
				Date.parse(asked.get("to") ?? "") > Date.parse(second)
			)
				return {
					items: [{ start: second, end: isoAt("2026-09-02", "16:00") }],
				};
			return { items: [], accounts: [] };
		});
		await harness?.waitFor(
			() => harness?.text().includes("This clashes with") === true,
			"the clash on the second day",
		);
	});

	it("lists what takes the whole day, and leaves out what doesn't", async () => {
		const answering = server(() => "Accepted");
		const allDay = (
			summary: string,
			day: string,
			next: string,
			transparency = "Opaque",
		) => ({
			calendarId: CALENDAR,
			calendarObjectId: summary,
			recurrenceId: "",
			icalUid: summary,
			summary,
			start: `${day}T00:00:00+02:00`,
			end: `${next}T00:00:00+02:00`,
			allDay: true,
			status: "Confirmed",
			transparency,
			zoneCertainty: "Local",
			etag: "etag-1",
			hasRecurrence: false,
			participation: "Unscheduled",
		});
		await mount((call) =>
			call.path.endsWith("/calendar-events")
				? {
						items: [
							allDay("Moving house", "2026-08-31", "2026-09-02"),
							allDay("Yesterday's fair", "2026-08-31", "2026-09-01"),
							allDay("A birthday", "2026-09-01", "2026-09-02", "Transparent"),
						],
					}
				: answering(call),
		);
		await harness?.waitFor(
			() => harness?.text().includes("Moving house") === true,
			"the event that takes the day",
		);
		assert.doesNotMatch(harness?.text() ?? "", /fair|birthday/);
	});

	it("offers no other times until the calendars were checked, and checks again when asked", async () => {
		const answering = server(() => "Accepted");
		const reads: ((answer: unknown) => void)[] = [];
		await mount((call) =>
			call.path.endsWith("/calendar-free-busy")
				? new Promise((resolve) => {
						reads.push(resolve);
					})
				: answering(call),
		);
		const says = (text: string) =>
			harness?.waitFor(
				() => harness?.text().includes(text) === true,
				`the card to say "${text}"`,
			);
		const offersNoTimes = () => {
			const offer = harness?.byText("button", "Offer other times") as
				| HTMLButtonElement
				| undefined;
			assert.equal(offer?.disabled, true);
			press("Offer other times");
			assert.doesNotMatch(harness?.text() ?? "", /Free, half an hour each/);
		};

		await says("Reading your calendars");
		offersNoTimes();

		await harness?.waitFor(() => reads.length === 1, "the first check");
		reads[0](httpError(500));
		await says("Couldn't check your calendars");
		offersNoTimes();

		press("Try again");
		await harness?.waitFor(() => reads.length === 2, "the second check");
		await says("Reading your calendars");
		offersNoTimes();

		reads[1]({ items: [] });
		await says("Nothing else is booked over it");
		press("Offer other times");
		await says("Free, half an hour each");
	});

	it("takes open times away while they are unchecked, and brings them back with the ticks", async () => {
		const answering = server(() => "Declined");
		const reads: ((answer: unknown) => void)[] = [];
		await mount((call) =>
			call.path.endsWith("/calendar-free-busy")
				? new Promise((resolve) => {
						reads.push(resolve);
					})
				: answering(call),
		);
		const says = (text: string) =>
			harness?.waitFor(
				() => harness?.text().includes(text) === true,
				`the panel to say "${text}"`,
			);
		const listsNoTimes = () =>
			assert.doesNotMatch(harness?.text() ?? "", /Free, half an hour each/);
		const ticked = () =>
			harness
				?.queryAll('button[aria-pressed="true"]')
				.map((slot) => slot.textContent);

		await harness?.waitFor(() => reads.length === 1, "the first check");
		reads[0]({ items: [] });
		await says("Nothing else is booked over it");
		press("Offer other times");
		await says("Free, half an hour each");
		press("09:00 – 09:30");
		const before = ticked();
		assert.equal(before?.length, 1);

		press("Decline");
		await harness?.waitFor(() => reads.length === 2, "the second check");
		reads[1](httpError(500));
		await says("Couldn't check your calendars");
		listsNoTimes();

		press("Try again");
		await says("Reading your calendars");
		listsNoTimes();

		await harness?.waitFor(() => reads.length === 3, "the third check");
		reads[2]({ items: [] });
		await says("Free, half an hour each");
		assert.deepEqual(ticked(), before);
	});

	it("opens no times for the next invitation until asked, and ticks none of them", async () => {
		let state: RemitImapCalendarSuggestionResponse["state"] = "Pending";
		const reads: ((answer: unknown) => void)[] = [];
		await mount((call) => {
			if (call.path.endsWith("/calendars")) return { items: calendars };
			if (call.path.endsWith("/config")) return { accounts: [] };
			if (call.path.endsWith("/decline")) state = "Declined";
			if (call.path.endsWith("/calendar-suggestions"))
				return {
					items: [
						invitation(state),
						{
							...invitation("Pending"),
							suggestionId: READING,
							icalUid: "uid-2",
							summary: "Planning day",
							dtStart: "2026-09-08T08:00:00+00:00",
							dtEnd: "2026-09-08T09:00:00+00:00",
							endsAtUtc: "2026-09-08T09:00:00Z",
						},
					],
				};
			if (
				call.path.endsWith("/calendar-free-busy") &&
				call.url.includes("2026-09-08")
			)
				return new Promise((resolve) => {
					reads.push(resolve);
				});
			return call.path.endsWith("/decline") ? invitation(state) : { items: [] };
		});
		await harness?.waitFor(
			() => harness?.text().includes("Nothing else is booked") === true,
			"the first day to be checked",
		);
		press("Offer other times");
		press("09:00 – 09:30");
		press("Decline");
		await harness?.waitFor(
			() =>
				/Attached invitationPlanning day.*Reading your calendars/.test(
					harness?.text() ?? "",
				),
			"the next invitation to be read",
		);
		assert.doesNotMatch(harness?.text() ?? "", /Free, half an hour each/);

		await harness?.waitFor(() => reads.length === 1, "that day's check");
		reads[0]({ items: [] });
		await harness?.waitFor(
			() => harness?.text().includes("Nothing else is booked") === true,
			"that day to be checked",
		);
		assert.doesNotMatch(harness?.text() ?? "", /Free, half an hour each/);

		press("Offer other times");
		await harness?.waitFor(
			() => harness?.text().includes("Free, half an hour each") === true,
			"the times of the checked day",
		);
		assert.equal(harness?.queryAll('button[aria-pressed="true"]').length, 0);
	});

	for (const [label, state] of [
		["Add to calendar", "Accepted"],
		["Maybe", "Tentative"],
		["Stop offering invitations from Alice", "Dismissed"],
	] as const)
		it(`closes the times on "${label}", and brings them back on Change`, async () => {
			const answering = server((call) =>
				call.path.endsWith("/reopen") ? "Pending" : state,
			);
			await mount(answering);
			await harness?.waitFor(
				() => harness?.text().includes("Nothing else is booked") === true,
				"the day to be checked",
			);
			press("Offer other times");
			press("09:00 – 09:30");

			press(label);
			await harness?.waitFor(
				() =>
					harness
						?.queryAll("button")
						.some((button) => button.textContent === "Change") === true,
				"the answered card",
			);
			assert.doesNotMatch(harness?.text() ?? "", /Free, half an hour each/);

			await harness?.waitFor(
				() => !harness?.byText("button", "Change").hasAttribute("disabled"),
				"the answer to land",
			);
			press("Change");
			await harness?.waitFor(
				() => harness?.text().includes("Free, half an hour each") === true,
				"the times to come back",
			);
			assert.equal(harness?.queryAll('button[aria-pressed="true"]').length, 1);
		});

	it("doesn't take the event it just added for a clash", async () => {
		const answering = server(() => "Accepted");
		let accepted = false;
		let showAnswer = () => {};
		await mount(async (call) => {
			if (call.path.endsWith("/accept")) accepted = true;
			if (accepted && call.path.endsWith("/calendar-free-busy"))
				return {
					items: [
						{ start: "2026-09-01T08:00:00Z", end: "2026-09-01T09:00:00Z" },
					],
				};
			if (
				accepted &&
				call.path.endsWith("/messages/msg-1/calendar-suggestions")
			)
				await new Promise<void>((resolve) => {
					showAnswer = resolve;
				});
			return answering(call);
		});
		press("Add to calendar");
		await harness?.waitFor(
			() => http?.to("/calendar-free-busy").length === 2,
			"the busy time to be read again",
		);
		await harness?.wait(50);
		assert.doesNotMatch(harness?.text() ?? "", /This clashes with/);
		showAnswer();
		await harness?.waitFor(
			() => harness?.text().includes("On your calendar") === true,
			"the card to read back the accepted state",
		);
	});

	it("doesn't call the time free once a clash was accepted", async () => {
		const answering = server(() => "Accepted");
		await mount((call) =>
			call.path.endsWith("/calendar-free-busy")
				? {
						items: [
							{ start: "2026-09-01T08:30:00Z", end: "2026-09-01T10:00:00Z" },
						],
					}
				: answering(call),
		);
		await harness?.waitFor(
			() => harness?.text().includes("This clashes with") === true,
			"the clash to show",
		);
		press("Add to calendar");
		await harness?.waitFor(
			() => harness?.text().includes("On your calendar") === true,
			"the card to read back the accepted state",
		);
		assert.doesNotMatch(harness?.text() ?? "", /Nothing else is booked/);
	});

	describe("when its old version is still on the calendar", () => {
		const oldVersion = {
			icalUid: "uid-1",
			start: "2026-09-01T08:00:00Z",
			end: "2026-09-01T09:00:00Z",
		};
		const mountOver = (freeBusy: { items: object[]; events: object[] }) => {
			const answering = server(() => "Accepted");
			return mount((call) =>
				call.path.endsWith("/calendar-free-busy") ? freeBusy : answering(call),
			);
		};

		it("doesn't take that for a clash", async () => {
			await mountOver({ items: [oldVersion], events: [oldVersion] });
			await harness?.waitFor(
				() => harness?.text().includes("Nothing else is booked") === true,
				"the time to be checked",
			);
		});

		it("still shows another meeting over it, with that meeting's own time", async () => {
			const other = {
				icalUid: "uid-2",
				start: "2026-09-01T08:30:00Z",
				end: "2026-09-01T10:00:00Z",
			};
			await mountOver({
				items: [{ start: oldVersion.start, end: other.end }],
				events: [oldVersion, other],
			});
			const clock = (iso: string) =>
				formatInstantClock(isoOnClock(iso, deviceTimeZone()));
			await harness?.waitFor(
				() =>
					harness
						?.text()
						.includes(`Busy ${clock(other.start)} – ${clock(other.end)}`) ===
					true,
				"the clash with the other meeting",
			);
		});
	});

	it("declines through the API", async () => {
		await mount(server(() => "Declined"));
		press("Decline");

		await harness?.waitFor(
			() => harness?.text().includes("You declined") === true,
			"the card to read back the declined state",
		);
		assert.equal(
			http?.to(`/calendar-suggestions/${SUGGESTION}/decline`).length,
			1,
		);
	});

	it("names the mail's sender on the mute button, which is who the rule matches", async () => {
		await mount(server(() => "Dismissed"));
		const text = harness?.text() ?? "";
		assert.match(text, /Stop offering invitations from Alice/);
		assert.doesNotMatch(
			text,
			/Stop offering invitations from organizer@example\.test/,
		);
	});

	it("mutes the sender by dismissing with a sender rule, and the tab stays put", async () => {
		await mount(server(() => "Dismissed"));
		press("Stop offering invitations from Alice");

		await harness?.waitFor(
			() => harness?.text().includes("You dismissed this") === true,
			"the card to read back the dismissed state",
		);
		assert.doesNotMatch(harness?.text() ?? "", /Add to calendar/);
		const dismissed =
			http?.to(`/calendar-suggestions/${SUGGESTION}/dismiss`) ?? [];
		assert.equal(dismissed.length, 1);
		assert.deepEqual(dismissed[0].body, { muteSender: true });
	});

	for (const [label, state] of [
		["Add to calendar", "Accepted"],
		["Maybe", "Tentative"],
		["Decline", "Declined"],
		["Stop offering invitations from Alice", "Dismissed"],
	] as const) {
		it(`takes a ${state} answer back through the API, and asks again`, async () => {
			await mount(
				server((call) => (call.path.endsWith("/reopen") ? "Pending" : state)),
			);
			press(label);
			await harness?.waitFor(
				() => harness?.text().includes("Change") === true,
				"the card to offer Change once answered",
			);

			press("Change");

			await harness?.waitFor(
				() => harness?.text().includes("Add to calendar") === true,
				"the answers to be offered again once the server reopened it",
			);
			assert.equal(
				http?.to(`/calendar-suggestions/${SUGGESTION}/reopen`).length,
				1,
			);
		});
	}

	it("offers no Change on an answer its cancellation was answered over", async () => {
		await mount((call) => {
			if (call.path.endsWith("/calendars")) return { items: calendars };
			if (call.path.endsWith("/messages/msg-1/calendar-suggestions"))
				return {
					items: [
						{ ...invitation("Accepted"), answerOvertakenBy: "Cancellation" },
					],
				};
			return { items: [], accounts: [] };
		});

		await harness?.waitFor(
			() => harness?.text().includes("On your calendar") === true,
			"the card to read back the accepted state",
		);
		assert.equal(harness?.text().includes("Change"), false);
	});
});

(globalThis as { self?: typeof globalThis }).self ??= globalThis;

const READING = "33333333-3333-4333-8333-333333333333";

const routedMount = async (
	items: RemitImapCalendarSuggestionResponse[],
): Promise<AnyRouter> => {
	http = mockFetch((call: HttpCall): unknown => {
		if (call.path.endsWith("/calendars")) return { items: calendars };
		if (call.path.endsWith("/messages/msg-1/calendar-suggestions"))
			return { items };
		return { items: [], accounts: [] };
	});
	const rootRoute = createRootRoute({ component: Harness });
	const routeTree = rootRoute.addChildren([
		createRoute({
			getParentRoute: () => rootRoute,
			path: "/mail",
			component: () => null,
		}),
		createRoute({
			getParentRoute: () => rootRoute,
			path: "/calendar/$view/$date/suggestion/$suggestionId",
			component: () => null,
		}),
	]);
	const router = createRouter({
		routeTree,
		history: createMemoryHistory({ initialEntries: ["/mail"] }),
	}) as unknown as AnyRouter;
	await router.load();
	harness = createDomHarness();
	harness.renderApp(createElement(RouterProvider, { router }));
	await harness.waitFor(
		() => harness?.text().includes("Quarterly review") === true,
		"the invitation to be drawn",
	);
	return router;
};

const answered = (): HttpCall[] =>
	(http?.calls ?? []).filter((call) => call.method === "POST");

describe("changing a suggestion beside the message before adding it", () => {
	it("opens the editor for a reading from the thread on the day it falls", async () => {
		const router = await routedMount([
			invitation("Pending"),
			{
				...invitation("Pending"),
				suggestionId: READING,
				source: "TextHeuristic",
				summary: "Lunch with Sam",
			},
		]);
		await harness?.waitFor(
			() => harness?.text().includes("Lunch with Sam") === true,
			"the reading to be drawn",
		);

		press("Change first");
		await harness?.waitFor(
			() => router.state.location.pathname.includes(READING),
			"the editor to be opened",
		);

		assert.equal(
			router.state.location.pathname,
			`/calendar/day/2026-09-01/suggestion/${READING}`,
		);
		assert.deepEqual(answered(), []);
	});

	it("sends an invitation nobody could put on a clock to the editor instead of adding it", async () => {
		const router = await routedMount([
			{ ...invitation("Pending"), zoneCertainty: "Ambiguous" },
		]);

		press("Add to calendar");
		await harness?.waitFor(
			() => router.state.location.pathname.includes(SUGGESTION),
			"the editor to be opened",
		);

		assert.equal(
			router.state.location.pathname,
			`/calendar/day/2026-09-01/suggestion/${SUGGESTION}`,
		);
		assert.deepEqual(answered(), []);
	});

	it("applies a cancellation read out of the thread, and offers no editor for it", async () => {
		const router = await routedMount([
			invitation("Accepted"),
			{
				...invitation("Pending"),
				suggestionId: READING,
				source: "TextHeuristic",
				method: "Cancel",
				zoneCertainty: "Ambiguous",
				summary: "Lunch with Sam",
			},
		]);
		await harness?.waitFor(
			() => harness?.text().includes("Lunch with Sam") === true,
			"the reading to be drawn",
		);
		const card = harness?.query('article[aria-label="Lunch with Sam"]');
		if (!card) throw new Error("the reading's card is not drawn");
		const buttons = [...card.querySelectorAll("button")];
		assert.equal(
			buttons.some((button) => button.textContent?.includes("Change first")),
			false,
		);
		const add = buttons.find((button) =>
			button.textContent?.includes("Add to calendar"),
		);
		if (!add) throw new Error("the reading offers no Add");
		harness?.click(add);

		await harness?.waitFor(
			() => answered().some((call) => call.path.endsWith(`/${READING}/accept`)),
			"the cancellation to be applied",
		);
		assert.equal(router.state.location.pathname, "/mail");
	});
});

describe("a subscribed calendar behind the panel", () => {
	const opened = async (items: RemitImapCalendarSuggestionResponse[]) => {
		let reads = 0;
		http = mockFetch(({ path }) => {
			if (path.endsWith("/calendars/refresh")) {
				reads += 1;
				return { requestedAt: 100 };
			}
			if (path.endsWith("/calendars"))
				return {
					items: [
						{
							...calendars[0],
							source: "Subscribed",
							subscriptionEnabled: true,
							subscriptionCheckedAt: reads * 100,
							syncSequence: 1 + reads,
						},
					],
				};
			if (path.endsWith("/calendar-suggestions")) return { items };
			if (path.endsWith("/calendar-free-busy") && reads > 0)
				return {
					items: [
						{ start: "2026-09-01T08:30:00Z", end: "2026-09-01T10:00:00Z" },
					],
				};
			return { items: [], accounts: [] };
		});
		harness = createDomHarness();
		const router = threadRouter(Harness, "/mail/inbox/thread-1/msg-1");
		await router.load();
		harness.renderApp(createElement(RouterProvider, { router }));
	};

	it("is read again, and a new clash shows by itself", async () => {
		await opened([invitation("Pending")]);
		await harness?.waitFor(
			() => harness?.text().includes("This clashes with") === true,
			"the clash to show",
			5000,
		);
		assert.equal(http?.to("/calendars/refresh").length, 1);
	});

	it("is left alone for a message that is not about a time", async () => {
		await opened([]);
		await harness?.waitFor(
			() =>
				http?.to("/calendar-suggestions").length === 1 &&
				harness?.queryClient.isFetching() === 0,
			"the panel to be read",
		);
		await harness?.wait(10);
		assert.equal(http?.to("/calendars/refresh").length, 0);
	});
});

describe("an invitation a newer revision replaced", () => {
	const retired = (
		supersededByThreadId: string,
	): RemitImapCalendarSuggestionResponse => ({
		...invitation("Superseded"),
		supersededByMessageId: "msg-2",
		supersededByThreadId,
	});

	const serving =
		(suggestion: RemitImapCalendarSuggestionResponse) =>
		(call: HttpCall): unknown => {
			if (call.path.endsWith("/calendars")) return { items: calendars };
			if (call.path.endsWith("/messages/msg-1/calendar-suggestions"))
				return { items: [suggestion] };
			return { items: [], accounts: [] };
		};

	it("opens the conversation that carries the newer revision", async () => {
		const router = await mount(serving(retired("thread-2")));
		assert.match(harness?.text() ?? "", /has sent a newer version of this/);

		press("Open the newer invitation");

		await harness?.waitFor(
			() => router.state.location.pathname === "/mail/inbox/thread-2/msg-2",
			"the reading pane to move to the newer revision",
		);
	});

	it("offers no way there when the newer message sits in no conversation", async () => {
		await mount(serving(retired("")));

		assert.match(harness?.text() ?? "", /has sent a newer version of this/);
		assert.equal(
			harness
				?.queryAll("button")
				.some((button) =>
					button.textContent?.includes("Open the newer invitation"),
				),
			false,
		);
	});
});
