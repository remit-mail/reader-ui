import assert from "node:assert/strict";
import { test } from "node:test";
import { act, createElement } from "react";
import { ErrorBannerProvider } from "../components/ui/ErrorBannerProvider";
import { textIdOf } from "../lib/draft-text";
import { canUpdate } from "../lib/pwa-update";
import { createDomHarness } from "../test-support/dom";
import { mockDraftFetch, mockFetch } from "../test-support/http";
import { type DraftData, useSaveDraft } from "./useSaveDraft";
import "../lib/client";

const PLACE = { name: "compose" };

test("a new draft finishes after unmount without reopening the composer", async () => {
	const harness = createDomHarness();
	let finish!: () => void;
	const saving = new Promise<void>((resolve) => {
		finish = resolve;
	});
	let navigations = 0;
	let save!: (data: DraftData) => void;
	const http = mockFetch(async () => {
		await saving;
		return { outboxMessageId: "new-draft" };
	});
	function Probe() {
		const hook = useSaveDraft({
			onDraftCreated: () => {
				navigations++;
			},
			onDraftSaved: () => undefined,
			onIdFound: () => undefined,
			onSaveFailed: () => undefined,
			place: PLACE,
		});
		save = (data) => hook.saveDraft(hook.openDraft, data);
		return null;
	}
	try {
		harness.renderApp(
			createElement(ErrorBannerProvider, null, createElement(Probe)),
		);
		await harness.flush();
		act(() =>
			save({
				accountId: "acc-1",
				toAddresses: ["recipient@example.com"],
				ccAddresses: [],
				bccAddresses: [],
				subject: "Final subject",
				textBody: "Final bytes",
			}),
		);
		harness.unmount();
		assert.equal(canUpdate(), false);
		await harness.waitFor(
			() => http.calls.some((call) => call.method === "POST"),
			"the scheduled create runs after unmount",
			3000,
		);
		assert.equal(http.calls.at(-1)?.body?.textBody, "Final bytes");
		assert.equal(canUpdate(), false);
		finish();
		await harness.waitFor(
			canUpdate,
			"the completed create releases its blocker",
		);
		assert.equal(navigations, 0);
	} finally {
		finish();
		harness.close();
		http.restore();
	}
});

test("a draft larger than the tab may keep is still saved, and leaves no older copy", async () => {
	const kept = Object.getOwnPropertyDescriptor(globalThis, "sessionStorage");
	Object.defineProperty(globalThis, "sessionStorage", {
		configurable: true,
		value: window.sessionStorage,
	});
	const harness = createDomHarness();
	const draft = (textBody: string) => ({
		accountId: "acc-1",
		toAddresses: ["recipient@example.com"],
		ccAddresses: [],
		bccAddresses: [],
		subject: "Subject",
		textBody,
	});
	const http = mockDraftFetch(() => ({
		outboxMessageId: "draft-1",
		...draft("Saved before"),
	}));
	let save!: (data: DraftData) => void;
	function Probe() {
		const hook = useSaveDraft({
			partitionKey: "P",
			outboxMessageId: "draft-1",
			onDraftCreated: () => undefined,
			onDraftSaved: () => undefined,
			onIdFound: () => undefined,
			onSaveFailed: () => undefined,
			place: PLACE,
		});
		save = (data) => hook.saveDraft(hook.openDraft, data);
		hook.openDraft.known = [textIdOf(draft("Saved before"))];
		return null;
	}
	try {
		harness.renderApp(
			createElement(ErrorBannerProvider, null, createElement(Probe)),
		);
		await harness.flush();
		act(() => save(draft("Typed first")));
		assert.equal(window.sessionStorage.length, 1);

		const large = "x".repeat(5_300_000);
		act(() => save(draft(large)));
		assert.equal(window.sessionStorage.length, 0);
		await harness.waitFor(
			() => http.calls.some((call) => call.method === "PATCH"),
			"the draft is saved",
			3000,
		);
		assert.equal(http.calls.at(-1)?.body?.textBody, large);
	} finally {
		harness.close();
		http.restore();
		window.sessionStorage.clear();
		if (kept) Object.defineProperty(globalThis, "sessionStorage", kept);
		else Reflect.deleteProperty(globalThis, "sessionStorage");
	}
});
