import { getRuntimeConfig } from "../runtime-config";
import type { Telemetry } from "./telemetry";
import { noopTelemetry } from "./telemetry";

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

/** Only a host that sets a monitor downloads the client. Records wait for it. */
export function initRum(): Telemetry {
	const config = getRuntimeConfig().rum;
	if (!config.appMonitorId) {
		return noopTelemetry;
	}

	const loaded = import("./aws-rum")
		.then(({ startRum }) => startRum(config))
		.catch((error): Telemetry => {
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
