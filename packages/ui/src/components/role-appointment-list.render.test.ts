import "@remit/test-dom";
import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { act, createElement } from "react";
import { createRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";
import {
	type CandidateFolder,
	type RoleAppointment,
	RoleAppointmentList,
} from "./role-appointment-list.js";

const noop = () => {};

const folders: CandidateFolder[] = [
	{
		mailboxId: "mb-inbox",
		providerPath: "INBOX",
		hierarchyDelimiter: "/",
		messageCount: 4821,
	},
	{
		mailboxId: "mb-concepten",
		providerPath: "INBOX/Concepten",
		hierarchyDelimiter: "/",
		messageCount: 340,
	},
	{
		mailboxId: "mb-drafts",
		providerPath: "INBOX/Drafts",
		hierarchyDelimiter: "/",
		messageCount: 0,
	},
	{
		mailboxId: "mb-news",
		providerPath: "INBOX/Nieuwsbrieven",
		hierarchyDelimiter: "/",
		messageCount: 2870,
	},
];

const appointed = (mailboxId: string): RoleAppointment => ({
	mailboxId,
	source: "Appointed",
});

const list = (
	appointments: Record<string, RoleAppointment>,
	displayNames: Record<string, string> = {},
) =>
	createElement(RoleAppointmentList, {
		accountEmail: "you@example.com",
		folders,
		appointments,
		displayNames,
		onAppoint: noop,
		onRename: noop,
	});

const render = (...args: Parameters<typeof list>): string =>
	renderToString(list(...args));

/** What a role's picker offers, read from its open list. */
function offered(
	appointments: Record<string, RoleAppointment>,
	roleLabel: string,
): string[] {
	const container = document.createElement("div");
	document.body.appendChild(container);
	const root = createRoot(container);
	act(() => root.render(list(appointments)));
	const picker = container.querySelector<HTMLElement>(
		`[aria-label="Folder for ${roleLabel}"]`,
	);
	act(() => picker?.click());
	const options = [...document.querySelectorAll('[role="option"]')].map(
		(option) => option.textContent ?? "",
	);
	act(() => root.unmount());
	container.remove();
	return options;
}

describe("RoleAppointmentList", () => {
	it("renders a rename field only for an appointed role", () => {
		const html = render({ drafts: appointed("mb-concepten") });
		assert.match(html, /Display name for Drafts/);
		assert.doesNotMatch(html, /Display name for Sent/);
	});

	it("lists unappointed folders under Other folders", () => {
		const html = render({
			drafts: appointed("mb-concepten"),
			inbox: appointed("mb-inbox"),
		});
		assert.match(html, /Other folders/);
		assert.match(html, /Nieuwsbrieven/);
		assert.match(html, /Drafts/);
	});

	it("keeps an appointed folder out of the Other folders list", () => {
		const html = render({ drafts: appointed("mb-concepten") });
		const otherIdx = html.indexOf("Other folders");
		assert.ok(otherIdx >= 0);
		assert.doesNotMatch(html.slice(otherIdx), /Concepten/);
	});

	it("says where each answer came from, in front of the path", () => {
		assert.match(
			render({ drafts: appointed("mb-concepten") }),
			/Chosen by you · INBOX\/Concepten/,
		);
		assert.match(
			render({ drafts: { mailboxId: "mb-concepten", source: "Flagged" } }),
			/The mail server marks it as Drafts · INBOX\/Concepten/,
		);
		const detected = render({
			drafts: { mailboxId: "mb-concepten", source: "Detected" },
		});
		assert.match(detected, /Detected automatically · INBOX\/Concepten/);
		assert.doesNotMatch(detected, /Matched by name|Set as Drafts/);
		assert.match(
			render({ inbox: { mailboxId: "mb-inbox", source: "Reserved" } }),
			/The account&#x27;s own INBOX · INBOX/,
		);
		assert.match(
			render({ drafts: { mailboxId: "mb-concepten", source: "Proposed" } }),
			/Matched by name, not confirmed · INBOX\/Concepten/,
		);
	});

	it("announces the provenance with the control that changes it", () => {
		const html = render({ drafts: appointed("mb-concepten") });
		const described = /aria-describedby="([^"]+)"/.exec(html);
		assert.ok(described);
		assert.match(html, new RegExp(`id="${described[1]}"`));
	});

	it("reads an unfilled role as a decision waiting, not an error", () => {
		const html = render({ archive: { mailboxId: null, source: "None" } });
		assert.match(
			html,
			/Not set — pick the folder this account uses for Archive\.</,
		);
	});

	it("says only Trash gates a verb when it is unfilled", () => {
		const html = render({ trash: { mailboxId: null, source: "None" } });
		assert.match(html, /Deleting mail needs one\./);
	});

	it("calls out a stale Trash with the folder that vanished and its repair", () => {
		const html = render({
			trash: {
				mailboxId: null,
				source: "Stale",
				staleFolderPath: "INBOX/Prullenbak",
			},
		});
		assert.match(
			html,
			/The folder you chose for Trash — INBOX\/Prullenbak — is gone from the mail server\./,
		);
		assert.match(html, /Deleting mail is stopped until you pick another one\./);
		assert.match(html, /Pick a folder/);
		assert.match(html, /role="alert"/);
	});

	it("names what reader fell back to for a stale non-Trash role", () => {
		const html = render({
			drafts: {
				mailboxId: "mb-drafts",
				source: "Stale",
				staleFolderPath: "INBOX/Concepten",
			},
		});
		assert.match(
			html,
			/The folder you chose for Drafts — INBOX\/Concepten — is gone from the mail server\./,
		);
		assert.match(html, /reader is using Drafts instead\./);
		assert.doesNotMatch(html, /Deleting mail is stopped/);
	});

	it("says nothing about a fallback it cannot name", () => {
		const html = render({
			drafts: {
				mailboxId: null,
				source: "Stale",
				staleFolderPath: "INBOX/Concepten",
			},
		});
		assert.match(html, /is gone from the mail server\.</);
		assert.doesNotMatch(html, /reader is using/);
	});

	it("announces the stale callout with the control that repairs it", () => {
		const html = render({
			trash: {
				mailboxId: null,
				source: "Stale",
				staleFolderPath: "INBOX/Prullenbak",
			},
		});
		const notice = /id="([^"]+)"[^>]*>The folder you chose for Trash/.exec(
			html,
		);
		assert.ok(notice, "the callout carries an id");
		assert.match(
			html,
			new RegExp(`aria-describedby="${notice[1]}"`),
			"the Select that repairs the role points at it",
		);
	});
});

describe("RoleAppointmentList — the server’s own delimiter (#877)", () => {
	const dotted: CandidateFolder[] = [
		{
			mailboxId: "mb-inbox",
			providerPath: "INBOX",
			hierarchyDelimiter: ".",
			messageCount: 4821,
		},
		{
			mailboxId: "mb-concepten",
			providerPath: "INBOX.Projects.Concepten",
			hierarchyDelimiter: ".",
			messageCount: 340,
		},
		{
			mailboxId: "mb-news",
			providerPath: "INBOX.Projects.Nieuwsbrieven",
			hierarchyDelimiter: ".",
			messageCount: 2870,
		},
	];

	const renderDotted = (
		appointments: Record<string, RoleAppointment>,
	): string =>
		renderToString(
			createElement(RoleAppointmentList, {
				accountEmail: "you@example.com",
				folders: dotted,
				appointments,
				displayNames: {},
				onAppoint: noop,
				onRename: noop,
			}),
		);

	it("offers the picker option by its leaf", () => {
		const html = renderDotted({ drafts: appointed("mb-concepten") });
		assert.match(html, />Concepten · 340 msgs</);
	});

	it("names the stale-appointment fallback by its leaf", () => {
		const html = renderDotted({
			drafts: {
				mailboxId: "mb-concepten",
				source: "Stale",
				staleFolderPath: "INBOX.Projects.Oud",
			},
		});
		assert.match(html, /reader is using Concepten instead\./);
	});

	it("lists an unappointed folder by its leaf under Other folders", () => {
		const html = renderDotted({ drafts: appointed("mb-concepten") });
		const other = html.slice(html.indexOf("Other folders"));
		assert.match(other, />Nieuwsbrieven</);
		assert.doesNotMatch(other, />INBOX.Projects.Nieuwsbrieven</);
	});
});

describe("a canonical role cannot be unset (#873)", () => {
	for (const [state, archive] of Object.entries({
		appointed: appointed("mb-concepten"),
		unfilled: { mailboxId: null, source: "None" } as const,
	})) {
		it(`offers the folders and nothing that clears an ${state} role`, () => {
			assert.deepEqual(offered({ archive }, "Archive"), [
				"INBOX · 4821 msgs",
				"Concepten · 340 msgs",
				"Drafts · 0 msgs",
				"Nieuwsbrieven · 2870 msgs",
			]);
		});
	}

	it("names the unfilled picker with a placeholder", () => {
		assert.match(
			render({ archive: { mailboxId: null, source: "None" } }),
			/>Choose a folder</,
		);
	});
});
