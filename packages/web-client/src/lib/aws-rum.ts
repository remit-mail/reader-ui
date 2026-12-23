import { AwsRum } from "aws-rum-web";
import type { RumConfig } from "../runtime-config";
import type { Telemetry } from "./telemetry";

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

function scrubError(error: Error): Error {
	const scrubbed = new Error(scrubIds(error.message));
	scrubbed.name = error.name;
	scrubbed.stack = error.stack && scrubIds(error.stack);
	return scrubbed;
}

export function createRumTelemetry(rum: AwsRum): Telemetry {
	return {
		recordPageView(path: string): void {
			rum.recordPageView(sanitizePath(path));
		},

		recordError(error: Error, context?: Record<string, string>): void {
			rum.recordError(scrubError(error));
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

export function startRum(config: RumConfig): Telemetry {
	return createRumTelemetry(
		new AwsRum(config.appMonitorId, "1.0.0", config.region, {
			sessionSampleRate: 1,
			identityPoolId: config.identityPoolId,
			endpoint: `https://dataplane.rum.${config.region}.amazonaws.com`,
			// `recordError` needs the errors plugin. What the plugin captures by itself
			// is not scrubbed, so it ignores all of that.
			telemetries: ["performance", ["errors", { ignore: () => true }]],
			disableAutoPageView: true,
			allowCookies: false,
			enableXRay: false,
		}),
	);
}
