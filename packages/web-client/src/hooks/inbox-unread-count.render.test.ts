/** The unified inbox's unread count, when a change meets one still loading or filtered. */

import assert from "node:assert/strict";
import { afterEach, it } from "node:test";
import { createElement } from "react";
import {
	type CollectionCriteria,
	UNIFIED_INBOX,
} from "../lib/collection-criteria";
import { createDomHarness, type DomHarness } from "../test-support/dom";
import { type HttpMock, mockFetch } from "../test-support/http";
import { useCollectionUnreadCount } from "./useCollectionThreads";
import { useToggleReadFor } from "./useMarkAsRead";
import { useToggleStar } from "./useToggleStar";

let dom: DomHarness | undefined;
let http: HttpMock | undefined;
afterEach(() => {
	dom?.close();
	http?.restore();
});

const mount = <T>(useHook: () => T) => {
	let value: T | undefined;
	const Probe = () => {
		value = useHook();
		return null;
	};
	const harness = createDomHarness();
	dom = harness;
	harness.renderApp(createElement(Probe));
	return {
		waitFor: harness.waitFor,
		hook: () => {
			if (value === undefined) throw new Error("the hook did not render");
			return value;
		},
	};
};

const useStarAndCount = (criteria?: CollectionCriteria) => ({
	...useToggleStar({ mailboxId: "inbox", threadId: "thread-1" }),
	unread: useCollectionUnreadCount(UNIFIED_INBOX, criteria),
});

it("gives up a first count that is still loading when mail is marked read", async () => {
	const seam = mockFetch(({ path }) => {
		if (path !== "/threads") return { successCount: 1, failureCount: 0 };
		return seam.to("/threads").length === 1
			? new Promise(() => {})
			: { items: [], count: 2 };
	});
	http = seam;
	const { hook, waitFor } = mount(() => ({
		...useToggleReadFor({ mailboxId: "inbox" }),
		unread: useCollectionUnreadCount(UNIFIED_INBOX),
	}));
	await waitFor(() => seam.to("/threads").length === 1);

	hook().toggleReadFor(["m1"], true);
	await waitFor(() => hook().unread === 2);

	const counts = seam.to("/threads");
	assert.equal(counts.length, 2);
	assert.equal(counts[0].signal?.aborted, true);
});

it("counts the starred mail again after a star, and nothing else", async () => {
	const seam = mockFetch(({ path }) =>
		path === "/threads" ? { items: [], count: seam.to("/threads").length } : {},
	);
	http = seam;
	const starred = mount(() => useStarAndCount({ starred: true }));
	await starred.waitFor(() => starred.hook().unread === 1);
	starred.hook().toggleStar("m1", false);
	await starred.waitFor(() => starred.hook().unread === 2);
	assert.equal(seam.to("/threads").length, 2);
	dom?.close();

	const plain = mount(() => useStarAndCount());
	await plain.waitFor(() => plain.hook().unread === 3);
	plain.hook().toggleStar("m1", false);
	await plain.waitFor(
		() => seam.to("/flags").length === 2 && !plain.hook().isPending,
	);
	assert.equal(seam.to("/threads").length, 3);
});
