import type {
	RemitImapCalendarEventInstance,
	RemitImapCalendarEventResponse,
	RemitImapCalendarResponse,
	RemitImapCalendarSuggestionResponse,
	RemitImapCalendarTaskResponse,
	RemitImapCreateCalendarInput,
} from "@remit/api-http-client/types.gen.ts";

export const WORK_CALENDAR = "11111111-1111-4111-8111-111111111111";
export const ROADMAP_OBJECT = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";
export const STANDUP_OBJECT = "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb";
export const STANDUP_RECURRENCE = "2026-06-10T07:15:00Z";

export const STORY_DATE = "2026-06-10";
export const STORY_WEEK = `/calendar/week/${STORY_DATE}`;

const calendarAccount = "cfg-story";

export const calendars: RemitImapCalendarResponse[] = [
	{
		calendarId: WORK_CALENDAR,
		accountConfigId: calendarAccount,
		urlSegment: "work",
		displayName: "Northwind",
		color: "Cal1",
		componentSet: "VeventOnly",
		source: "UserCreated",
		timezone: "Europe/Amsterdam",
		syncSequence: 1,
		createdAt: 0,
		updatedAt: 0,
	} as RemitImapCalendarResponse,
];

/** A calendar as the server answers it once its feed was read. */
export const subscribedCalendar = (
	input: Pick<
		RemitImapCreateCalendarInput,
		"displayName" | "urlSegment" | "color" | "subscriptionUrl"
	>,
	index: number,
): RemitImapCalendarResponse => ({
	...calendars[0],
	calendarId: `33333333-3333-4333-8333-${String(index).padStart(12, "0")}`,
	urlSegment: input.urlSegment,
	displayName: input.displayName,
	color: input.color ?? "Cal1",
	source: "Subscribed",
	subscriptionUrl: input.subscriptionUrl ?? "",
	subscriptionEnabled: true,
	subscriptionCheckedAt: 1,
	subscriptionFetchedAt: 1,
	subscriptionError: "",
});

export const taskList: RemitImapCalendarResponse = {
	...calendars[0],
	calendarId: "22222222-2222-4222-8222-222222222222",
	urlSegment: "work-tasks",
	displayName: "Northwind tasks",
	componentSet: "VtodoOnly",
};

export const staffingTask: RemitImapCalendarTaskResponse = {
	calendarTaskId: "eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee",
	calendarId: taskList.calendarId,
	resourceName: "staffing.ics",
	icalUid: "uid-staffing",
	icalData: "",
	etag: "etag-1",
	summary: "Send staffing numbers",
	description: "Share the updated headcount with the roadmap team.",
	due: `${STORY_DATE}T14:30:00+02:00`,
	dueAt: `${STORY_DATE}T12:30:00Z`,
	allDay: false,
	completed: false,
	createdAt: 0,
	updatedAt: 0,
};

export const billingSuggestion: RemitImapCalendarSuggestionResponse = {
	suggestionId: "cccccccc-cccc-4ccc-8ccc-cccccccccccc",
	accountConfigId: calendarAccount,
	messageId: "msg-1",
	bodyPartId: "part-1",
	icalUid: "uid-kickoff",
	sequence: 0,
	method: "Request",
	source: "IcalendarPart",
	state: "Pending",
	summary: "Billing migration kickoff",
	dtStart: "2026-06-11T14:00:00+02:00",
	dtEnd: "2026-06-11T15:00:00+02:00",
	endsAtUtc: "2026-06-11T13:00:00Z",
	allDay: false,
	location: "Room Noord",
	organizer: "priya@example.invalid",
	zoneCertainty: "Explicit",
	acceptedCalendarObjectId: "",
	supersededByMessageId: "",
	supersededByThreadId: "",
	createdAt: 0,
	updatedAt: 0,
	answerOvertakenBy: "None",
};

const template = {
	calendarId: WORK_CALENDAR,
	calendarObjectId: ROADMAP_OBJECT,
	recurrenceId: "",
	icalUid: "uid-roadmap",
	summary: "",
	start: "",
	end: "",
	allDay: false,
	status: "Confirmed",
	transparency: "Opaque",
	zoneCertainty: "Explicit",
	etag: "etag-1",
	hasRecurrence: false,
	participation: "Unscheduled",
} as RemitImapCalendarEventInstance;

const at = (
	summary: string,
	day: string,
	from: string,
	to: string,
	over: Partial<RemitImapCalendarEventInstance> = {},
): RemitImapCalendarEventInstance =>
	({
		...template,
		...over,
		summary,
		start: `2026-06-${day}T${from}:00+02:00`,
		end: `2026-06-${day}T${to}:00+02:00`,
	}) as RemitImapCalendarEventInstance;

export const roadmap = at("Roadmap review", "10", "10:00", "11:30");

export const standup = at("Standup", "10", "09:15", "09:30", {
	calendarObjectId: STANDUP_OBJECT,
	icalUid: "uid-standup",
	recurrenceId: STANDUP_RECURRENCE,
	hasRecurrence: true,
	participation: "NeedsAction",
});

/** A fortnight that is mostly empty, which is what a real fortnight looks like. */
export const fortnight: RemitImapCalendarEventInstance[] = [
	standup,
	roadmap,
	at("Dentist", "11", "11:00", "12:00", {
		icalUid: "uid-dentist",
		calendarObjectId: "cccccccc-cccc-4ccc-8ccc-cccccccccccc",
	}),
	at("Retro", "18", "16:00", "17:00", {
		icalUid: "uid-retro",
		calendarObjectId: "dddddddd-dddd-4ddd-8ddd-dddddddddddd",
	}),
];

/** What the calendar added in a story brings along. */
export const feedEvents: RemitImapCalendarEventInstance[] = [
	at("Swimming lesson", "10", "12:30", "13:30", {
		icalUid: "uid-swimming",
		calendarObjectId: "eeeeeeee-0000-4000-8000-000000000001",
	}),
	at("Parents' evening", "11", "13:30", "15:00", {
		icalUid: "uid-parents",
		calendarObjectId: "eeeeeeee-0000-4000-8000-000000000002",
	}),
	at("Bike repair", "12", "09:30", "10:30", {
		icalUid: "uid-bike",
		calendarObjectId: "eeeeeeee-0000-4000-8000-000000000003",
	}),
];

export const roadmapResource: RemitImapCalendarEventResponse = {
	calendarObjectId: ROADMAP_OBJECT,
	calendarId: WORK_CALENDAR,
	resourceName: "roadmap.ics",
	icalUid: "uid-roadmap",
	icalData: [
		"BEGIN:VCALENDAR",
		"BEGIN:VEVENT",
		"SUMMARY:Roadmap review",
		"LOCATION:Room Zuid",
		"DESCRIPTION:Bring the staffing numbers.",
		"END:VEVENT",
		"END:VCALENDAR",
	].join("\r\n"),
	etag: "etag-1",
	sequence: 0,
	syncSequence: 1,
	summary: roadmap.summary,
	dtStart: roadmap.start,
	dtEnd: roadmap.end,
	allDay: roadmap.allDay,
	zoneCertainty: roadmap.zoneCertainty,
	status: roadmap.status,
	transparency: roadmap.transparency,
	hasRecurrence: roadmap.hasRecurrence,
	expandedThrough: "",
	createdAt: 0,
	updatedAt: 0,
	participation: roadmap.participation,
	organizer: "",
	attendees: [],
	attendeeCounts: { accepted: 0, declined: 0, tentative: 0, needsAction: 0 },
	sends: [],
};

export const standupResource: RemitImapCalendarEventResponse = {
	...roadmapResource,
	calendarObjectId: STANDUP_OBJECT,
	resourceName: "standup.ics",
	icalUid: "uid-standup",
	summary: standup.summary,
	dtStart: standup.start,
	dtEnd: standup.end,
	hasRecurrence: standup.hasRecurrence,
	participation: standup.participation,
	organizer: "sam@example.com",
	attendees: [
		{
			email: "sam@example.com",
			displayName: "Sam",
			role: "Organizer",
			status: "Accepted",
		},
		{
			email: "alice.tan@acme.example",
			displayName: "Alice",
			role: "Guest",
			status: "NeedsAction",
		},
	],
	attendeeCounts: { accepted: 1, declined: 0, tentative: 0, needsAction: 1 },
	icalData: [
		"BEGIN:VCALENDAR",
		"BEGIN:VEVENT",
		"SUMMARY:Standup",
		"ORGANIZER;CN=Sam:mailto:sam@example.com",
		"ATTENDEE;CN=Alice;PARTSTAT=NEEDS-ACTION:mailto:alice.tan@acme.example",
		"RRULE:FREQ=WEEKLY;BYDAY=MO,TU,WE,TH,FR",
		"END:VEVENT",
		"END:VCALENDAR",
	].join("\r\n"),
};

export const calendarStoryData = {
	calendars,
	calendarEvents: fortnight,
	calendarResources: [roadmapResource, standupResource],
};
