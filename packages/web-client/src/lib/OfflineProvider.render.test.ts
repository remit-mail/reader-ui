import assert from "node:assert/strict";
import { it } from "node:test";
import { QueryClient } from "@tanstack/react-query";
import { createElement, type ReactNode, useEffect, useState } from "react";
import { createDomHarness } from "../test-support/dom";
import { OfflineProvider } from "./OfflineProvider";
import { OfflineRuntime, type OfflineState } from "./offline-runtime";
import { OFFLINE_FORMAT } from "./offline-store";

globalThis.localStorage = window.localStorage;

it("a gate that admits the app after a refused check checks the session again", async () => {
	const dom = createDomHarness();
	const runtime = new OfflineRuntime({
		sessionUrl: "/api/session",
		reauthenticate() {},
	});
	try {
		runtime.start = async () => {};
		runtime.state = { verified: false, session: { status: "signedOut" } };
		let checks = 0;
		runtime.verify = async () => {
			checks++;
			return true;
		};
		const Gate = ({ children }: { children: ReactNode }) => {
			const [open, setOpen] = useState(false);
			return open
				? children
				: createElement(
						"button",
						{ type: "button", onClick: () => setOpen(true) },
						"Sign in",
					);
		};
		dom.render(
			createElement(OfflineProvider, {
				runtime,
				client: new QueryClient(),
				gate: Gate,
				// biome-ignore lint/correctness/noChildrenProp: the provider requires children in its props
				children: createElement("p", null, "Inbox"),
			}),
		);
		await dom.flush();
		assert.equal(checks, 0);
		dom.click(dom.byText("button", "Sign in"));
		await dom.waitFor(() => checks === 1, "the admitted app checks again");
		assert.match(dom.text(), /Inbox/);
	} finally {
		dom.close();
		(Reflect.get(runtime, "channel") as BroadcastChannel).close();
	}
});

it("a verified session admits the app past a gate that stays closed", async () => {
	const dom = createDomHarness();
	const runtime = new OfflineRuntime({
		sessionUrl: "/api/session",
		reauthenticate() {},
	});
	try {
		runtime.start = async () => {};
		const Gate = () => createElement("p", null, "Sign in");
		dom.render(
			createElement(OfflineProvider, {
				runtime,
				client: new QueryClient(),
				gate: Gate,
				// biome-ignore lint/correctness/noChildrenProp: the provider requires children in its props
				children: createElement("p", null, "Remove downloads"),
			}),
		);
		await dom.flush();
		assert.doesNotMatch(dom.text(), /Remove downloads/);
		(
			runtime as unknown as { update(patch: Partial<OfflineState>): void }
		).update({
			verified: true,
			partition: {
				key: "tenant-a",
				generation: "generation-a",
				epoch: "epoch-a",
				format: OFFLINE_FORMAT,
			},
		});
		await dom.waitFor(
			() => dom.text().includes("Remove downloads"),
			"the verified session renders the app",
		);
	} finally {
		dom.close();
		localStorage.clear();
		(Reflect.get(runtime, "channel") as BroadcastChannel).close();
	}
});

it("a later session check never remounts the admitted app", async () => {
	const dom = createDomHarness();
	const runtime = new OfflineRuntime({
		sessionUrl: "/api/session",
		reauthenticate() {},
	});
	try {
		runtime.start = async () => {};
		const update = (patch: Partial<OfflineState>) =>
			(
				runtime as unknown as { update(patch: Partial<OfflineState>): void }
			).update(patch);
		let mounts = 0;
		const App = () => {
			useEffect(() => {
				mounts++;
			}, []);
			return createElement("p", null, "Inbox");
		};
		dom.render(
			createElement(OfflineProvider, {
				runtime,
				client: new QueryClient(),
				gate: ({ children }: { children: ReactNode }) => children,
				// biome-ignore lint/correctness/noChildrenProp: the provider requires children in its props
				children: createElement(App),
			}),
		);
		await dom.flush();
		const partition = {
			key: "tenant-a",
			generation: "generation-a",
			epoch: "epoch-a",
			format: OFFLINE_FORMAT,
		};
		update({ verified: true, partition });
		await dom.flush();
		const admitted = mounts;
		update({ verified: false });
		await dom.flush();
		update({ verified: true });
		await dom.flush();
		assert.equal(mounts, admitted);
	} finally {
		dom.close();
		localStorage.clear();
		(Reflect.get(runtime, "channel") as BroadcastChannel).close();
	}
});
