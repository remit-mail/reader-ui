import { syncOperationsTriggerSyncMutation } from "@remit/api-http-client/@tanstack/react-query.gen.ts";
import { useMutation } from "@tanstack/react-query";
import { useTelemetry } from "../lib/telemetry-context";

interface UseTriggerSyncResult {
	trigger: (accountId: string) => void;
	triggerAsync: (accountId: string) => Promise<unknown>;
	isPending: boolean;
	// TanStack types this as the generated wire body now that the operation
	// declares its failures; by the time it arrives, `client.ts`'s error
	// interceptor has re-wrapped it as an `ApiError` and `taggedFetch` a
	// transport failure as a `NetworkError`. `unknown` is what the declared type
	// and the real one agree on, and every reader goes through
	// `formatErrorMessage`.
	error: unknown;
	reset: () => void;
}

/**
 * Trigger a server-side mailbox-list sync for an account.
 *
 * Wraps the generated `syncOperationsTriggerSync` mutation. The backend
 * enqueues a SYNC_MAILBOXES SQS event and the worker picks it up; the
 * mutation resolves as soon as the enqueue ack returns, not when the
 * sync itself finishes. What the round changed reaches the screen through
 * the status poll in `MailFreshnessProvider`.
 */
export const useTriggerSync = (): UseTriggerSyncResult => {
	const telemetry = useTelemetry();

	const mutation = useMutation({
		...syncOperationsTriggerSyncMutation(),
		onSuccess: () => {
			telemetry.recordEvent("sync.triggered");
		},
	});

	return {
		trigger: (accountId) => {
			mutation.mutate({ path: { accountId } });
		},
		triggerAsync: (accountId) => mutation.mutateAsync({ path: { accountId } }),
		isPending: mutation.isPending,
		error: mutation.error,
		reset: mutation.reset,
	};
};
