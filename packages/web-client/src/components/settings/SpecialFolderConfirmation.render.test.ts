import assert from "node:assert/strict";
import { afterEach, beforeEach, it } from "node:test";
import { configOperationsGetConfigOptions } from "@remit/api-http-client/@tanstack/react-query.gen.ts";
import { createElement } from "react";
import { createDomHarness, type DomHarness } from "../../test-support/dom";
import { makeSidebar } from "../../test-support/fixtures";
import { type HttpMock, httpError, mockFetch } from "../../test-support/http";
import {
	info,
	infoFolders,
	matthijs,
	matthijsFolders,
} from "../../test-support/special-folders";
import { SpecialFolderConfirmation } from "./SpecialFolderConfirmation";
import { SpecialFolderPrompt } from "./SpecialFolderPrompt";

let dom: DomHarness;
let http: HttpMock;
beforeEach(() => {
	globalThis.localStorage = window.localStorage;
});
afterEach(() => {
	dom?.close();
	http?.restore();
	localStorage.clear();
});

const select = (role: string) =>
	dom.query(`[aria-label="Folder for ${role}"]`) ??
	assert.fail(`Missing ${role}`);
const picked = (role: string) => dom.selected(select(role));
const button = (name: string) => dom.byText("button", name);

it("preselects real folders and saves all four, including unchanged choices, before completing", async () => {
	let completed = false;
	http = mockFetch((call) =>
		call.path === "/config"
			? { accounts: [matthijs] }
			: call.path.endsWith("/sidebar")
				? makeSidebar(matthijsFolders)
				: {},
	);
	dom = createDomHarness();
	// A cached create response must not seed the form.
	dom.queryClient.setQueryData(configOperationsGetConfigOptions().queryKey, {
		accounts: [{ ...matthijs, folderAppointments: [] }],
	});
	dom.renderApp(
		createElement(SpecialFolderConfirmation, {
			accountId: matthijs.accountId,
			onComplete: () => {
				completed = true;
			},
			onCancel: () => {},
		}),
	);
	await dom.waitFor(() => !!dom.query('[aria-label^="Folder for"]'));
	assert.deepEqual(["Trash", "Sent", "Drafts", "Archive"].map(picked), [
		"Deleted Messages · 73 msgs",
		"Sent Messages · 912 msgs",
		"Concepten · 34 msgs",
		"Archive · 19243 msgs",
	]);
	assert.equal(dom.queryAll('[aria-label^="Folder for"]').length, 4);
	assert.match(dom.text(), /INBOX\/Deleted Messages · 73 messages/);
	dom.select(select("Sent"), "Sent · 0 msgs");
	dom.click(button("Confirm folders"));
	await dom.waitFor(() => completed);
	const writes = http.calls.filter((call) => call.method === "PUT");
	assert.deepEqual(
		writes.map((call) => [call.path, call.body]),
		[
			["/accounts/acc-matthijs/folder-roles/Trash", { mailboxId: "trash" }],
			["/accounts/acc-matthijs/folder-roles/Sent", { mailboxId: "sent-empty" }],
			["/accounts/acc-matthijs/folder-roles/Drafts", { mailboxId: "drafts" }],
			["/accounts/acc-matthijs/folder-roles/Archive", { mailboxId: "archive" }],
		],
	);
});

it("preselects info's proposed Trash without hiding any of its alternatives", async () => {
	http = mockFetch((call) =>
		call.path === "/config" ? { accounts: [info] } : makeSidebar(infoFolders),
	);
	dom = createDomHarness();
	dom.renderApp(
		createElement(SpecialFolderConfirmation, {
			accountId: info.accountId,
			onComplete: () => {},
			onCancel: () => {},
		}),
	);
	await dom.waitFor(() => !!dom.query('[aria-label^="Folder for"]'));
	assert.equal(picked("Trash"), "Trash · 62 msgs");
	dom.click(select("Trash"));
	assert.deepEqual(
		Array.from(document.querySelectorAll('[role="option"]')).map(
			(option) => option.textContent,
		),
		[
			"Prullenbak · 3 msgs",
			"Trash · 62 msgs",
			"Deleted Messages · 0 msgs",
			"Spam · 17 msgs",
		],
	);
	assert.equal(
		(button("Confirm folders") as HTMLButtonElement).disabled,
		false,
	);
});

it("leaves failed writes open and never signals completion", async () => {
	let completed = false;
	http = mockFetch((call) =>
		call.path === "/config"
			? { accounts: [matthijs] }
			: call.path.endsWith("/sidebar")
				? makeSidebar(matthijsFolders)
				: httpError(409),
	);
	dom = createDomHarness();
	dom.renderApp(
		createElement(SpecialFolderConfirmation, {
			accountId: matthijs.accountId,
			onComplete: () => {
				completed = true;
			},
			onCancel: () => {},
		}),
	);
	await dom.waitFor(() => !!dom.query('[aria-label^="Folder for"]'));
	dom.click(button("Confirm folders"));
	await dom.waitFor(() => dom.text().includes("Couldn't save special folders"));
	assert.equal(completed, false);
	assert.equal(http.calls.filter((call) => call.method === "PUT").length, 1);
});

it("persists dismissal per account and does not prompt resolved accounts", () => {
	http = mockFetch();
	dom = createDomHarness();
	dom.renderApp(createElement(SpecialFolderPrompt, { account: matthijs }));
	assert.equal(dom.query("button"), null);
	dom.renderApp(
		createElement(SpecialFolderPrompt, { key: info.accountId, account: info }),
	);
	assert.match(dom.text(), /Confirm special folders for info/);
	dom.click(dom.byLabel("Dismiss"));
	dom.unmount();
	dom = createDomHarness();
	dom.renderApp(createElement(SpecialFolderPrompt, { account: info }));
	assert.equal(dom.query("button"), null);
	assert.equal(http.calls.length, 0);
});

it("keeps the prompt after cancelling review, then confirms only selected roles once", async () => {
	http = mockFetch((call) =>
		call.path === "/config"
			? { accounts: [info] }
			: call.path.endsWith("/sidebar")
				? makeSidebar(infoFolders)
				: {},
	);
	dom = createDomHarness();
	dom.renderApp(createElement(SpecialFolderPrompt, { account: info }));
	dom.click(button("Review folders"));
	await dom.waitFor(() => !!dom.query('[aria-label^="Folder for"]'));
	dom.click(button("Cancel"));
	assert.match(dom.text(), /Confirm special folders for info/);
	dom.click(button("Review folders"));
	await dom.waitFor(() => !!dom.query('[aria-label^="Folder for"]'));
	dom.click(button("Confirm folders"));
	await dom.waitFor(() => dom.text() === "");
	assert.deepEqual(
		http.calls
			.filter((call) => call.method === "PUT")
			.map((call) => [call.path, call.body]),
		[["/accounts/acc-info/folder-roles/Trash", { mailboxId: "trash" }]],
	);
	dom.unmount();
	dom = createDomHarness();
	dom.renderApp(createElement(SpecialFolderPrompt, { account: info }));
	assert.equal(dom.text(), "");
});
