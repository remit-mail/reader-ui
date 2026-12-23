import { getRuntimeConfig } from "../runtime-config";
import { APP_SHA } from "./app-info";
import { sessionFetch } from "./session";

/**
 * A metadata-only error report for the Worker's `POST /api/client-errors`
 * (remit-mail/reader-cloudflare#239). It carries a kind, the leaf route id,
 * an HTTP status and the bundle's commit: never an identity, a concrete path,
 * a query or a message.
 */
export interface ClientErrorReport {
	kind: "escalated" | "offlineContent";
	route: string;
	status?: number;
	buildCommit: string;
	clientTime: string;
}

let leafRoute = (): string | undefined => undefined;

/** The app router names the leaf route of the current location, read when a report is made. */
export const setRouteSource = (source: () => string | undefined): void => {
	leafRoute = source;
};

export const currentRoute = (): string | undefined => leafRoute();

/**
 * Sends nothing where no route matches: the Worker accepts only route ids. A
 * host reporting an expiry after renewal passes the time the session lapsed.
 */
export const reportClientError = (
	kind: ClientErrorReport["kind"],
	status?: number,
	clientTime: string = new Date().toISOString(),
): void => {
	const route = leafRoute();
	if (route === undefined) return;
	const report: ClientErrorReport = {
		kind,
		route,
		status,
		buildCommit: APP_SHA,
		clientTime,
	};
	// Best effort: a host without the endpoint answers 404, and an offline
	// device rejects. Neither is retried or becomes an error of its own.
	void sessionFetch(`${getRuntimeConfig().apiUrl}/client-errors`, {
		method: "POST",
		keepalive: true,
		credentials: "same-origin",
		referrerPolicy: "origin",
		headers: { "Content-Type": "application/json" },
		body: JSON.stringify(report),
	}).catch(() => undefined);
};

/** A read of downloaded mail: a failure reports `offlineContent` and stays the caller's. */
export const readDownloadedMail = async <T>(read: Promise<T>): Promise<T> => {
	try {
		return await read;
	} catch (error) {
		reportClientError("offlineContent");
		throw error;
	}
};
