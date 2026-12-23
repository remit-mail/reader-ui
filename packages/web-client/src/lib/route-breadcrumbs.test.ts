import assert from "node:assert/strict";
import { beforeEach, describe, it } from "node:test";
import {
	__resetRouteBreadcrumbs,
	getRecentRoutes,
	recordRoute,
} from "./route-breadcrumbs";

beforeEach(() => {
	__resetRouteBreadcrumbs();
});

describe("recordRoute", () => {
	it("keeps the route's id and never the pathname", () => {
		recordRoute("/mail/inbox/abc-123", "/mail/inbox/$threadId/");
		const [entry] = getRecentRoutes();
		assert.equal(entry.route, "/mail/inbox/$threadId/");
		assert.ok(entry.timestamp);
		assert.ok(!JSON.stringify(entry).includes("abc-123"));
	});

	it("counts a second thread as a step and the same path once", () => {
		recordRoute("/mail/inbox/abc-123", "/mail/inbox/$threadId/");
		recordRoute("/mail/inbox/abc-123", "/mail/inbox/$threadId/");
		recordRoute("/mail/inbox/abc-456", "/mail/inbox/$threadId/");
		assert.equal(getRecentRoutes().length, 2);
	});

	it("keeps only the last eight navigations", () => {
		for (let i = 0; i < 12; i++) recordRoute(`/mail/${i}`, `/route/${i}`);
		const entries = getRecentRoutes();
		assert.equal(entries.length, 8);
		assert.equal(entries[0].route, "/route/4");
		assert.equal(entries[7].route, "/route/11");
	});
});
