import type {
	RemitImapAccountResponse,
	RemitImapAccountSignIn,
	RemitImapCalendarResponse,
	RemitImapSignInProvider,
} from "@remit/api-http-client/types.gen.ts";
import { accountWithFolders, MINUTE } from "./mail-world";

export const ALICE = "alice.tan@gmail.example";

/** What the server lists while it only reads the calendar from Google. */
export const GOOGLE: RemitImapSignInProvider = {
	key: "google",
	name: "Google",
	services: ["Calendar"],
};

export const GOOGLE_WITH_MAIL: RemitImapSignInProvider = {
	...GOOGLE,
	services: ["Mail", "Calendar"],
};

export const googleSignIn = (
	overrides: Partial<RemitImapAccountSignIn> = {},
): RemitImapAccountSignIn => ({
	provider: GOOGLE.key,
	name: GOOGLE.name,
	state: "Active",
	grantedServices: ["Calendar"],
	outsideClassification: "NotNeeded",
	openChanges: 0,
	...overrides,
});

export const ACCOUNT = "acc-alice";

const alice: RemitImapAccountResponse = {
	...accountWithFolders(ACCOUNT, ALICE, "Alice"),
	lastSyncAt: Date.now() - 2 * MINUTE,
};

/** It never shared its mail, so it has no folders and no mail server. */
export const calendarOnly = (
	overrides: Partial<RemitImapAccountSignIn> = {},
): RemitImapAccountResponse => ({
	...alice,
	authType: "oauth",
	syncedServices: ["Calendar"],
	lastSyncAt: undefined,
	folderAppointments: [],
	signIn: googleSignIn(overrides),
});

/** Gmail with an app password, as it goes in without a Google sign-in. */
export const appPassword = (
	signIn?: RemitImapAccountSignIn,
): RemitImapAccountResponse => ({
	...alice,
	imapHost: "imap.gmail.com",
	smtpHost: "smtp.gmail.com",
	syncedServices: signIn ? ["Mail", "Calendar"] : ["Mail"],
	signIn,
});

/** Google brings its mail too. */
export const mailAndCalendar = (
	overrides: Partial<RemitImapAccountResponse> = {},
	signIn: Partial<RemitImapAccountSignIn> = {},
): RemitImapAccountResponse => ({
	...alice,
	authType: "oauth",
	syncedServices: ["Mail", "Calendar"],
	signIn: googleSignIn({ grantedServices: ["Mail", "Calendar"], ...signIn }),
	...overrides,
});

/** The calendars Alice shares, checked a few minutes ago. */
export const GOOGLE_CALENDARS: RemitImapCalendarResponse[] = [
	{ calendarId: "google-mine", displayName: "My calendar" },
	{ calendarId: "google-family", displayName: "Family" },
].map((calendar) => ({
	...calendar,
	accountId: ACCOUNT,
	accountConfigId: "cfg-1",
	urlSegment: calendar.calendarId,
	color: "Cal2",
	componentSet: "VeventOnly",
	source: "Connected",
	remoteCalendarId: calendar.calendarId,
	readOnly: false,
	timezone: "Europe/Amsterdam",
	subscriptionUrl: "",
	subscriptionEnabled: true,
	subscriptionCheckedAt: Date.now() - 3 * MINUTE,
	subscriptionFetchedAt: Date.now() - 3 * MINUTE,
	subscriptionError: "",
	syncSequence: 1,
	createdAt: 0,
	updatedAt: 0,
}));
