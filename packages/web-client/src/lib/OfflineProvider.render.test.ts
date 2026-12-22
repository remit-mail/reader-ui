import assert from "node:assert/strict";
import { test } from "node:test";
import { createElement, type ReactNode } from "react";
import { renderToString } from "react-dom/server";
import { OfflineProvider } from "./OfflineProvider";
import type { OfflineRuntime } from "./offline-runtime";

const gated = (address: string): boolean => {
	window.history.replaceState(null, "", address);
	return renderToString(
		createElement(OfflineProvider, {
			runtime: {} as OfflineRuntime,
			gate: ({ children }: { children: ReactNode }) =>
				createElement("section", null, children),
			// biome-ignore lint/correctness/noChildrenProp: no JSX in a `.ts` test, and createElement's variadic children do not satisfy a required prop
			children: "the app",
		}),
	).includes("<section>");
};

test("the path alone decides whether downloaded mail opens behind the sign-in gate", () => {
	try {
		assert.equal(gated("/mail/inbox"), false);
		assert.equal(gated("/mail/inbox?reauth=1"), false);
		assert.equal(gated("/reset-password/token"), true);
	} finally {
		window.history.replaceState(null, "", "/");
	}
});
