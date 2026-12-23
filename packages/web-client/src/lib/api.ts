import type { ApiError as ApiErrorWireBody } from "@remit/api-http-client/types.gen.ts";

export class ApiError extends Error {
	constructor(
		message: string,
		public status: number,
		public body?: unknown,
	) {
		super(message);
		this.name = "ApiError";
	}
}

/**
 * The wire body's coded half, re-checked at runtime. `ApiErrorWireBody` is the
 * generated flat shape the API sends; `ApiError` is the class every HTTP
 * failure arrives in, carrying that body at `.body`. Reading `code` off the
 * class is the bug #1004 is about, so nothing outside this module reaches for
 * either shape directly.
 */
export interface CodedApiErrorBody {
	code: ApiErrorWireBody["code"];
	details: Record<string, unknown> | undefined;
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
	typeof value === "object" && value !== null && !Array.isArray(value);

export const codedApiErrorBody = (
	error: unknown,
): CodedApiErrorBody | undefined => {
	const body = error instanceof ApiError ? error.body : error;
	if (!isRecord(body)) return undefined;
	const { code, details } = body;
	if (typeof code !== "string") return undefined;
	return { code, details: isRecord(details) ? details : undefined };
};

const failureMessage = (body: unknown, status: number): string => {
	if (isRecord(body) && Array.isArray(body.errors)) {
		const details = body.errors
			.filter(
				(error) =>
					isRecord(error) &&
					typeof error.path === "string" &&
					typeof error.message === "string",
			)
			.map((error) => `${error.path || "/"}: ${error.message}`);
		if (details.length > 0) return details.join("; ");
	}
	if (isRecord(body) && body.message !== undefined && body.message !== null) {
		const message = String(body.message);
		if (message) return message;
	}
	return `Request failed with status ${status}`;
};

/**
 * The one place an HTTP failure becomes an `ApiError`, so a test can hand a
 * consumer the exact value the error interceptor produces.
 */
export const wrapHttpFailure = (body: unknown, status: number): ApiError =>
	new ApiError(failureMessage(body, status), status, body);
