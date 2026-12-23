import type { AwsRum } from "aws-rum-web";
import { getRuntimeConfig, type RumConfig } from "../runtime-config";
import type { Telemetry } from "./telemetry";
import { noopTelemetry } from "./telemetry";

const ID_TOKEN_PATTERN =
	/([?&](token|access_token|id_token|authorization)=[^&]*)|\/messages\/[a-z0-9_-]+/gi;

const RESET_TOKEN_PATTERN = /\/reset-password\/[^/?#\s]+/gi;

function scrubIds(value: string): string {
	return value
		.replace(ID_TOKEN_PATTERN, "[redacted]")
		.replace(RESET_TOKEN_PATTERN, "/reset-password/[redacted]");
}

function sanitizePath(path: string): string {
	const qIndex = path.indexOf("?");
	const hIndex = path.indexOf("#");
	const cutAt =
		qIndex === -1 && hIndex === -1
			? path.length
			: qIndex === -1
				? hIndex
				: hIndex === -1
					? qIndex
					: Math.min(qIndex, hIndex);
	return scrubIds(path.slice(0, cutAt));
}

function scrubErrorMessage(error: Error): Error {
	const scrubbed = scrubIds(error.message);
	if (scrubbed === error.message) {
		return error;
	}
	const next = new Error(scrubbed);
	next.name = error.name;
	next.stack = error.stack;
	return next;
}

export function createRumTelemetry(rum: AwsRum): Telemetry {
	return {
		recordPageView(path: string): void {
			rum.recordPageView(sanitizePath(path));
		},

		recordError(error: Error, context?: Record<string, string>): void {
			rum.recordError(scrubErrorMessage(error));
			if (context) {
				rum.recordEvent("telemetry.error_context", context);
			}
		},

		recordEvent(name: string, attributes?: Record<string, string>): void {
			rum.recordEvent(name, attributes ?? {});
		},

		recordTiming(
			name: string,
			durationMs: number,
			attributes?: Record<string, string>,
		): void {
			rum.recordEvent("telemetry.timing", {
				...attributes,
				name,
				durationMs: String(durationMs),
			});
		},
	};
}

function toError(reason: unknown): Error {
	if (reason instanceof Error) {
		return reason;
	}
	return new Error(String(reason));
}

function installGlobalErrorHandlers(telemetry: Telemetry): void {
	window.addEventListener("error", (event: ErrorEvent): void => {
		telemetry.recordError(toError(event.error ?? event.message));
	});
	window.addEventListener(
		"unhandledrejection",
		(event: PromiseRejectionEvent): void => {
			telemetry.recordError(toError(event.reason));
		},
	);
}

async function loadRum(config: RumConfig): Promise<Telemetry> {
	const { AwsRum } = await import("aws-rum-web");
	return createRumTelemetry(
		new AwsRum(config.appMonitorId, "1.0.0", config.region, {
			sessionSampleRate: 1,
			identityPoolId: config.identityPoolId,
			endpoint: `https://dataplane.rum.${config.region}.amazonaws.com`,
			telemetries: ["performance"],
			disableAutoPageView: true,
			allowCookies: false,
			enableXRay: false,
		}),
	);
}

/** Only a host that sets a monitor downloads the client. Records wait for it. */
export function initRum(): Telemetry {
	const config = getRuntimeConfig().rum;
	if (!config.appMonitorId) {
		return noopTelemetry;
	}

	const loaded = loadRum(config).catch((error): Telemetry => {
		console.warn("Monitoring unavailable", error);
		return noopTelemetry;
	});
	const telemetry: Telemetry = {
		recordPageView: (...args) =>
			void loaded.then((rum) => rum.recordPageView(...args)),
		recordError: (...args) =>
			void loaded.then((rum) => rum.recordError(...args)),
		recordEvent: (...args) =>
			void loaded.then((rum) => rum.recordEvent(...args)),
		recordTiming: (...args) =>
			void loaded.then((rum) => rum.recordTiming(...args)),
	};
	installGlobalErrorHandlers(telemetry);
	return telemetry;
}
