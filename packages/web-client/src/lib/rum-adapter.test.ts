import assert from "node:assert/strict";
import { afterEach, beforeEach, describe, it } from "node:test";
import { AwsRum } from "aws-rum-web";
import { createRumTelemetry } from "./aws-rum";
import { initRum } from "./rum-adapter";

interface RumStub {
	appMonitorId: string;
	config: { telemetries: unknown[]; disableAutoPageView: boolean };
	calls: {
		recordPageView: string[];
		recordError: Error[];
		recordEvent: { name: string; attributes: Record<string, unknown> }[];
	};
}

function resetInstances(): void {
	(
		globalThis as unknown as { __AWS_RUM_MOCKS__: { instances: unknown[] } }
	).__AWS_RUM_MOCKS__ = { instances: [] };
}

function getLastInstance(): RumStub {
	const mocks = (
		globalThis as unknown as {
			__AWS_RUM_MOCKS__: { instances: RumStub[] };
		}
	).__AWS_RUM_MOCKS__;
	const instance = mocks.instances.at(-1);
	assert.ok(instance, "Expected an AwsRum instance to have been created");
	return instance;
}

function makeRum(): AwsRum {
	return new (
		AwsRum as unknown as new (
			id: string,
			v: string,
			r: string,
			c: Record<string, unknown>,
		) => AwsRum
	)("monitor-id", "1.0.0", "eu-west-1", {});
}

function stubCalls(rum: AwsRum): RumStub["calls"] {
	return (rum as unknown as RumStub).calls;
}

describe("createRumTelemetry", () => {
	let rum: AwsRum;

	beforeEach(() => {
		resetInstances();
		rum = makeRum();
	});

	it("recordPageView strips the entire query string", () => {
		const t = createRumTelemetry(rum);
		t.recordPageView("/callback?token=secret&next=/inbox");
		assert.equal(stubCalls(rum).recordPageView[0], "/callback");
	});

	it("recordPageView strips fragment-only paths", () => {
		const t = createRumTelemetry(rum);
		t.recordPageView("/inbox#fragment");
		assert.equal(stubCalls(rum).recordPageView[0], "/inbox");
	});

	it("recordPageView strips message id path segments", () => {
		const t = createRumTelemetry(rum);
		t.recordPageView("/messages/msg_abc123def456");
		assert.ok(
			!stubCalls(rum).recordPageView[0]?.includes("msg_abc123def456"),
			"message id must be redacted",
		);
	});

	it("recordPageView strips the reset link token", () => {
		const t = createRumTelemetry(rum);
		t.recordPageView("/reset-password/q8Zr2w1kVb0x");
		assert.equal(
			stubCalls(rum).recordPageView[0],
			"/reset-password/[redacted]",
		);
	});

	it("recordError scrubs message id tokens from error messages", () => {
		const t = createRumTelemetry(rum);
		const error = new Error("failed to load /messages/msg_abc123def456");
		t.recordError(error);
		const recorded = stubCalls(rum).recordError[0];
		assert.match(recorded?.stack ?? "", /failed to load/);
		assert.doesNotMatch(
			`${recorded?.message} ${recorded?.stack}`,
			/msg_abc123def456/,
			"message id must be scrubbed from the message and the stack",
		);
	});

	it("recordError keeps the name of the error", () => {
		const t = createRumTelemetry(rum);
		const error = new TypeError("token=secret leaked into /messages/msg_xyz");
		t.recordError(error);
		assert.equal(stubCalls(rum).recordError[0]?.name, "TypeError");
	});
});

describe("initRum", () => {
	afterEach(() => {
		delete globalThis.__REMIT_CONFIG__;
		delete (globalThis as unknown as { window?: unknown }).window;
	});

	it("leaves requests and page views to the adapter, which scrubs them", async () => {
		resetInstances();
		Object.assign(globalThis, { window: new EventTarget() });
		globalThis.__REMIT_CONFIG__ = {
			rum: { appMonitorId: "test-monitor-id" },
		};
		initRum();
		// The client loads on demand; the import above already holds it.
		await new Promise((resolve) => setImmediate(resolve));
		const { config } = getLastInstance();
		assert.ok(!config.telemetries.includes("http"));
		assert.equal(config.disableAutoPageView, true);
	});
});
