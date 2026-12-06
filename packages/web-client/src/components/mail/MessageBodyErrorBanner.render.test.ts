/** Rendering content recovery must not depend on a mounted identity SDK. */

import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { createElement } from "react";
import { renderToString } from "react-dom/server";
import { BodyFetchError } from "../../hooks/useMessageBodyContent";
import { MessageBodyErrorBanner } from "./MessageBodyErrorBanner";

const renderBanner = (error: unknown, onRetry?: () => void): string =>
	renderToString(
		createElement(MessageBodyErrorBanner, { error, onRetry }) as never,
	);

describe("MessageBodyErrorBanner renders without an identity SDK", () => {
	it("renders the body-missing variant without throwing — local-dev / production both reach this branch", () => {
		const html = renderBanner(
			new BodyFetchError("body-missing", "missing", 403),
		);
		assert.match(html, /Message body is missing in storage/);
		assert.match(html, /data-reason="body-missing"/);
	});

	it("renders the generic variant for unknown errors without crashing", () => {
		const html = renderBanner(new Error("network down"));
		assert.match(html, /Couldn.+t load message body/);
		assert.match(html, /network down/);
	});

	it("renders a Retry button when onRetry is supplied (every variant)", () => {
		const html = renderBanner(
			new BodyFetchError("body-missing", "missing", 403),
			() => undefined,
		);
		assert.match(html, /<button\b[^>]*>Retry<\/button>/);
	});
});
