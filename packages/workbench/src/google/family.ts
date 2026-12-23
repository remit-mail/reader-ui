import type { CalendarDescriptor, CalendarEventData } from "@remit/ui";

export const ALICE = "alice.tan@gmail.example";
export const ALICE_WORK = "alice@acme.example";

/** The operator's own service that sorts mail. */
export const SORTER = { name: "Sortwell", address: "sortwell.example" };

/** A button that a thumb can hit. */
export const TOUCH = "h-11 desktop:h-8";

export type Service = "Mail" | "Calendar";

export const SERVICES: { id: Service; says: string }[] = [
	{ id: "Mail", says: "Read and send your mail here." },
	{ id: "Calendar", says: "See and change your events here." },
];

export const DAY = "2026-06-10";

const google = { accountId: "google", accountLabel: ALICE };

export const OWN: CalendarDescriptor = {
	id: "own",
	accountId: "remit",
	accountLabel: "Remit",
	name: "Home",
	color: "cal-1",
};

/** Google gives a person's first calendar their address as its title. */
const MINE: CalendarDescriptor = {
	...google,
	id: "mine",
	name: "My calendar",
	color: "cal-2",
};

const FAMILY: CalendarDescriptor = {
	...google,
	id: "family",
	name: "Family",
	color: "cal-3",
};

const SCHOOL: CalendarDescriptor = {
	...google,
	id: "school",
	name: "School",
	color: "cal-4",
	readOnly: true,
};

export const GOOGLE_CALENDARS = [MINE, FAMILY, SCHOOL];

/** Hidden at Google, so they start off here. */
export const HIDDEN_AT_GOOGLE: CalendarDescriptor[] = [
	{ ...google, id: "birthdays", name: "Birthdays", color: "cal-5" },
	{ ...google, id: "rowing", name: "Rowing club", color: "cal-6" },
];

/** When and where an event is. */
export interface Version {
	start: string;
	end: string;
	location: string;
}

export const at = (
	day: number,
	from: string,
	to: string,
	location = "",
): Version => ({
	start: `2026-06-${String(day).padStart(2, "0")}T${from}:00+02:00`,
	end: `2026-06-${String(day).padStart(2, "0")}T${to}:00+02:00`,
	location,
});

export const event = (
	id: string,
	calendarId: string,
	title: string,
	version: Version,
	over: Partial<CalendarEventData> = {},
): CalendarEventData => ({
	id,
	calendarId,
	title,
	...version,
	allDay: false,
	notes: "",
	attendees: [],
	myRsvp: "accepted",
	threadId: "",
	threadSubject: "",
	timeZone: "Europe/Amsterdam",
	zoneCertainty: "local",
	recurrenceRule: "",
	seriesId: "",
	seriesException: false,
	status: "confirmed",
	...over,
});

const guest = (name: string, role: "organizer" | "attendee" = "attendee") => ({
	name,
	email: `${name.toLowerCase()}@example.org`,
	rsvp: "accepted" as const,
	role,
});

export const SWIMMING = event(
	"swimming",
	"family",
	"Swimming lesson",
	at(10, "10:00", "11:00", "West pool"),
);

export const LUNCH = event(
	"lunch",
	"mine",
	"Lunch with Yara",
	at(10, "12:30", "13:30", "The Corner Café"),
	{ attendees: [guest("Yara")] },
);

export const CHOIR = event(
	"choir",
	"mine",
	"Choir",
	at(10, "14:30", "15:30", "Town hall"),
	{ recurrenceRule: "Every Wednesday", seriesId: "choir" },
);

/** The person who invites to the picnic. */
export const HOST = "Tomas";

export const PICNIC = event(
	"picnic",
	"mine",
	"Picnic",
	at(10, "12:30", "14:00", "River park"),
	{
		attendees: [guest(HOST, "organizer"), guest("Mira"), guest("Alice")],
	},
);

export const WEEK: CalendarEventData[] = [
	event("bike", "own", "Bike repair", at(9, "09:30", "10:30")),
	event("dentist", "mine", "Dentist", at(11, "11:00", "12:00")),
	event("classroom", "school", "Open classroom", at(10, "16:30", "17:30")),
	event("parents", "school", "Parents' evening", at(11, "13:30", "15:00")),
	event("sports", "school", "Sports day", at(12, "09:00", "12:00")),
	event("market", "family", "Market with Mira", at(13, "10:00", "11:30")),
];

const dayText = new Intl.DateTimeFormat("en-GB", {
	weekday: "short",
	day: "numeric",
	month: "long",
	timeZone: "Europe/Amsterdam",
});

const clock = (moment: string): string => moment.slice(11, 16);

export const dayOf = ({ start }: Version): string =>
	dayText.format(new Date(start));

/** The list of changes gets no end time from the server. */
export const startOf = (version: Version): string =>
	`${dayOf(version)}, ${clock(version.start)}`;

export const hoursOf = ({ start, end }: Version): string =>
	`${clock(start)} – ${clock(end)}`;
