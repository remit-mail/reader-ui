import { messageOperationsGetRawMessageOptions } from "@remit/api-http-client/@tanstack/react-query.gen.ts";
import { FailureAlert, Skeleton } from "@remit/ui";

import { useQuery } from "@tanstack/react-query";

interface RawMessageViewProps {
	/** The message whose raw RFC822/MIME source to fetch and display. */
	messageId: string;
}

const LoadingSkeleton = () => (
	<div className="space-y-2" role="status" aria-label="Loading raw email">
		<Skeleton className="h-4" />
		<Skeleton className="h-4 w-11/12" />
		<Skeleton className="h-4 w-3/4" />
		<Skeleton className="h-4 w-5/6" />
	</div>
);

/**
 * Render the raw RFC822/MIME source (headers + body) of a message in a
 * scrollable monospace block. Distinguishes loading / failed / loaded so an
 * empty raw body is never confused with a fetch failure
 * (memory: feedback_never_hide_failure).
 */
export const RawMessageView = ({ messageId }: RawMessageViewProps) => {
	const { data, isLoading, isError, error, refetch } = useQuery(
		messageOperationsGetRawMessageOptions({ path: { messageId } }),
	);

	if (isLoading) {
		return (
			<div className="message-body">
				<LoadingSkeleton />
			</div>
		);
	}

	if (isError) {
		return (
			<div className="message-body">
				<FailureAlert
					title="Couldn't load the raw email"
					error={error}
					onRetry={() => refetch()}
				/>
			</div>
		);
	}

	const raw = data?.raw ?? "";
	if (raw === "") {
		return (
			<div className="message-body">
				<p className="text-muted-foreground text-dense italic">
					No raw source available for this message.
				</p>
			</div>
		);
	}

	return (
		<div className="message-body">
			<pre className="email-text whitespace-pre-wrap break-words text-dense leading-relaxed bg-muted rounded-md p-3 max-h-[32rem] overflow-auto">
				{raw}
			</pre>
		</div>
	);
};
