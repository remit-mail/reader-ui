import assert from "node:assert/strict";
import { test } from "node:test";
import { MutationCache, QueryCache, QueryClient } from "@tanstack/react-query";
import { act, createElement } from "react";
import { ErrorBannerProvider } from "../components/ui/ErrorBannerProvider";
import { ApiError } from "../lib/api";
import { escalate } from "../lib/escalate";
import { offerOffline } from "../lib/offline-runtime";
import { isSignedOut } from "../lib/signed-out";
import { createDomHarness } from "../test-support/dom";
import { mockFetch } from "../test-support/http";
import { useSaveDraft } from "./useSaveDraft";
import "../lib/client";

test("a 401 while a save is scheduled waits, and the save's own 401 renews", async () => {
	let renewals = 0;
	offerOffline({
		sessionUrl: "/api/session",
		reauthenticate: () => {},
		renewSession: () => {
			renewals++;
			return true;
		},
	});
	const http = mockFetch(() => new Response(null, { status: 401 }));
	const harness = createDomHarness({
		queryClient: new QueryClient({
			queryCache: new QueryCache({ onError: escalate }),
			mutationCache: new MutationCache({ onError: escalate }),
		}),
	});
	let save!: ReturnType<typeof useSaveDraft>["saveDraft"];
	function Probe() {
		save = useSaveDraft({
			outboxMessageId: "draft-one",
			onDraftCreated: () => undefined,
		}).saveDraft;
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
				toAddresses: ["friend@example.com"],
				subject: "Typed before the lapse",
			}),
		);

		escalate(new ApiError("Authentication required", 401));
		await harness.waitFor(
			() => http.to("/api/session").length === 1,
			"the background refusal read the session",
		);
		await harness.wait(20);
		assert.equal(renewals, 0);
		assert.equal(isSignedOut(), false);

		await harness.waitFor(
			() => renewals === 1,
			"the scheduled save's own refusal renews",
			4000,
		);
		assert.equal(http.to("/outbox/draft-one").length, 1);
		assert.equal(isSignedOut(), false);
	} finally {
		harness.close();
		http.restore();
	}
});
