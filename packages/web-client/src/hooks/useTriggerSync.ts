import { syncOperationsTriggerSyncMutation } from "@remit/api-http-client/@tanstack/react-query.gen.ts";
import { useMutation } from "@tanstack/react-query";
import { useTelemetry } from "../lib/telemetry-context";

interface UseTriggerSyncResult {
	triggerAsync: (accountId: string) => Promise<unknown>;
	isPending: boolean;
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
		triggerAsync: (accountId) => mutation.mutateAsync({ path: { accountId } }),
		isPending: mutation.isPending,
	};
};
