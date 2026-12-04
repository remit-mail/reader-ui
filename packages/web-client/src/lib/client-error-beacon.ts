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

let route = "";

/** The leaf route id of the resolved match, set by the router. */
export const recordRouteId = (routeId: string): void => {
	route = routeId;
};

const describe = (
	kind: ClientErrorReport["kind"],
	status?: number,
): ClientErrorReport => ({
	kind,
	route,
	status,
	buildCommit: APP_SHA,
	clientTime: new Date().toISOString(),
});

const send = (report: ClientErrorReport): void => {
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
): void => send(describe(kind, status));

const PENDING_SIGNED_OUT = "remit:pending-signed-out-report";

/**
 * An expired session cannot reach the endpoint behind it, so the one report
 * waits on the device beside the partition it happened in. The first expiry
 * stays, with its own time.
 */
export const keepSignedOutReport = (partitionKey: string): void => {
	if (localStorage.getItem(PENDING_SIGNED_OUT) !== null) return;
	localStorage.setItem(
		PENDING_SIGNED_OUT,
		JSON.stringify({ partitionKey, report: describe("signedOut") }),
	);
};

/** Sends the kept report once the session is the original partition again; drops it otherwise. */
export const settleSignedOutReport = (partitionKey: string): void => {
	const kept = localStorage.getItem(PENDING_SIGNED_OUT);
	if (kept === null) return;
	localStorage.removeItem(PENDING_SIGNED_OUT);
	const pending: { partitionKey: string; report: ClientErrorReport } =
		JSON.parse(kept);
	if (pending.partitionKey === partitionKey) send(pending.report);
};

export const dropSignedOutReport = (): void => {
	localStorage.removeItem(PENDING_SIGNED_OUT);
};
