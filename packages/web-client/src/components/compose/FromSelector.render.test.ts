/**
 * Issue #1014: when compose cannot resolve the sending account, the picker must
 * say that nothing is chosen, and never read as the first account's address.
 */

import assert from "node:assert/strict";
import { afterEach, describe, it } from "node:test";
import { configOperationsGetConfigQueryKey } from "@remit/api-http-client/@tanstack/react-query.gen.ts";
import { createElement } from "react";
import { createDomHarness, type DomHarness } from "../../test-support/dom";
import { makeAccount, makeConfig } from "../../test-support/fixtures";
import { FromSelector } from "./FromSelector";

let harness: DomHarness | undefined;

afterEach(() => {
	harness?.close();
	harness = undefined;
});

const ACCOUNTS = [
	makeAccount({ accountId: "acc-1", email: "alice@example.com" }),
	makeAccount({ accountId: "acc-2", email: "bob@example.com" }),
];

const mount = (selectedAccountId: string | undefined): DomHarness => {
	harness = createDomHarness();
	harness.queryClient.setQueryData(
		configOperationsGetConfigQueryKey(),
		makeConfig(ACCOUNTS),
	);
	harness.renderApp(
		createElement(FromSelector, {
			selectedAccountId,
			onSelect: () => undefined,
		}),
	);
	return harness;
};

const shown = (dom: DomHarness): string => {
	const picker = dom.query("#from-account-selector");
	if (!picker) throw new Error("the from-account select is not mounted");
	return dom.selected(picker);
};

describe("FromSelector with an unresolved account (#1014)", () => {
	it("shows a placeholder instead of the first account's address", () => {
		assert.equal(shown(mount(undefined)), "Choose an account");
	});

	it("shows the resolved account's address", () => {
		assert.equal(shown(mount("acc-2")), "bob@example.com");
	});

	it("shows the placeholder when selectedAccountId names an account no longer in config", () => {
		assert.equal(shown(mount("acc-missing")), "Choose an account");
	});
});
