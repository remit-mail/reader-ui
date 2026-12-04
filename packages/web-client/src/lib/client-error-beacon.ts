import { getRuntimeConfig } from "../runtime-config";
import { APP_SHA } from "./app-info";

/**
 * A metadata-only error report for the Worker's `POST /api/client-errors`
 * (remit-mail/reader-cloudflare#239). It carries a kind, the leaf route id,
 * an HTTP status and the bundle's commit: never an identity, a concrete path,
 * a query or a message.
 */
export interface ClientErrorReport {
	kind: "escalated" | "signedOut" | "offlineContent";
	route: string;
	status?: number;
	buildCommit: string;
	clientTime: string;
}

let leafRoute = (): string => "__root__";

/** The app router names the leaf route of the current location, read when a report is made. */
export const setRouteSource = (source: () => string): void => {
	leafRoute = source;
};

export const describeClientError = (
	kind: ClientErrorReport["kind"],
	status?: number,
): ClientErrorReport => ({
	kind,
	route: leafRoute(),
	status,
	buildCommit: APP_SHA,
	clientTime: new Date().toISOString(),
});

export const sendClientError = (report: ClientErrorReport): void => {
	// Best effort: a host without the endpoint answers 404, and an offline
	// device rejects. Neither is retried or becomes an error of its own.
	void fetch(`${getRuntimeConfig().apiUrl}/client-errors`, {
		method: "POST",
		keepalive: true,
		credentials: "same-origin",
		referrerPolicy: "origin",
		headers: { "Content-Type": "application/json" },
		body: JSON.stringify(report),
	}).catch(() => undefined);
};

export const reportClientError = (
	kind: ClientErrorReport["kind"],
	status?: number,
): void => sendClientError(describeClientError(kind, status));

/** Sends a stored expiry report field by field; a malformed record is dropped. */
export const sendKeptReport = (
	kept: Partial<Record<keyof ClientErrorReport, unknown>> | undefined,
): void => {
	const { route, status, buildCommit, clientTime } = kept ?? {};
	if (
		typeof route !== "string" ||
		typeof buildCommit !== "string" ||
		typeof clientTime !== "string" ||
		typeof status !== "number"
	)
		return;
	sendClientError({
		kind: "signedOut",
		route,
		status,
		buildCommit,
		clientTime,
	});
};
