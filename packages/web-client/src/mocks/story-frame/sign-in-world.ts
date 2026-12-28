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
	look: {
		logo: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48"><path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"/><path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"/><path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"/><path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"/></svg>`,
		description: "Gmail and Google Calendar.",
		pages: [
			'If Google says that it hasn\'t verified this app, go on only if you know who runs this Remit. Press "Advanced", then "Go to … (unsafe)".',
			"Tick every box, or Remit can't show everything you picked.",
		],
		connectedAppsUrl: "https://myaccount.google.com/connections",
	},
	imapHosts: ["imap.gmail.com"],
};

export const GOOGLE_WITH_MAIL: RemitImapSignInProvider = {
	...GOOGLE,
	services: ["Mail", "Calendar"],
};

export const MICROSOFT: RemitImapSignInProvider = {
	key: "microsoft",
	name: "Microsoft",
	services: ["Mail"],
	look: {
		logo: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 21 21"><path fill="#f25022" d="M1 1h9v9H1z"/><path fill="#00a4ef" d="M1 11h9v9H1z"/><path fill="#7fba00" d="M11 1h9v9h-9z"/><path fill="#ffb900" d="M11 11h9v9h-9z"/></svg>`,
		description: "Outlook.com and Microsoft 365.",
		pages: ["Allow what Remit asks for, or it can't show your mail."],
		mailHelp:
			'IMAP may be off for you. With Outlook.com, Hotmail or Live, let apps use IMAP: at outlook.com, open Settings, then "Mail", then "Forwarding and IMAP". With an account of work or school, ask your administrator to turn IMAP on. Then sign in again.',
	},
	imapHosts: ["outlook.office365.com"],
};

/** Made up: a provider that the app holds no word about. */
export const NORTHWIND: RemitImapSignInProvider = {
	key: "northwind",
	name: "Northwind",
	services: ["Mail", "Calendar"],
	look: {
		logo: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path fill="#0b7285" d="M12 1 22 23 12 18 2 23z"/></svg>`,
		description: "Northwind Post and Northwind Agenda.",
		pages: ["Type the code that Northwind sends you."],
		mailHelp: "Turn on Northwind Post for apps. Then sign in again.",
		connectedAppsUrl: "https://northwind.example/apps",
	},
	imapHosts: ["imap.northwind.example"],
};

export const googleSignIn = (
	overrides: Partial<RemitImapAccountSignIn> = {},
): RemitImapAccountSignIn => ({
	provider: GOOGLE.key,
	name: GOOGLE.name,
	state: "Active",
	grantedServices: ["Calendar"],
	outsideClassification: "NotNeeded",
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

/** Outlook, as an import leaves it and as it is when Microsoft ends it. */
export const outlookEnded = (
	overrides: Partial<RemitImapAccountResponse> = {},
): RemitImapAccountResponse =>
	mailAndCalendar(
		{
			email: "alice@outlook.example",
			imapHost: "outlook.office365.com",
			syncedServices: ["Mail"],
			connectionState: "reauth_required",
			...overrides,
		},
		{
			provider: MICROSOFT.key,
			name: MICROSOFT.name,
			state: "Ended",
			grantedServices: [],
		},
	);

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
