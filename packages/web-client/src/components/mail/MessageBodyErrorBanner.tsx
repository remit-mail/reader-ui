import { CircleAlert, X } from "@remit/ui/icons";
import { useState } from "react";
import {
	contentForReason,
	extractFallbackDetail,
	extractReason,
} from "./message-body-error-banner-content";

interface MessageBodyErrorBannerProps {
	error: unknown;
	onRetry?: () => void;
}

/** Inline content failures. */
export const MessageBodyErrorBanner = ({
	error,
	onRetry,
}: MessageBodyErrorBannerProps) => {
	const reason = extractReason(error);
	const fallback = extractFallbackDetail(error);
	const { title, detail } = contentForReason(reason, fallback);
	const [dismissed, setDismissed] = useState(false);

	if (dismissed) return null;

	return (
		<div
			role="alert"
			data-testid="message-body-error-banner"
			data-reason={reason}
			className="flex items-start gap-2 rounded-md border border-destructive/40 tint [--c:var(--fabric-bad)] px-3 py-2 text-dense"
		>
			<CircleAlert
				className="size-4 shrink-0 text-destructive mt-0.5"
				aria-hidden="true"
			/>
			<div className="flex-1 min-w-0">
				<p className="font-medium text-destructive">{title}</p>
				<p className="text-muted-foreground mt-1 break-words">{detail}</p>
			</div>
			<div className="flex shrink-0 items-center gap-3">
				{onRetry && (
					<button
						type="button"
						onClick={onRetry}
						className="text-dense font-medium text-primary hover:underline"
					>
						Retry
					</button>
				)}
				<button
					type="button"
					onClick={() => setDismissed(true)}
					aria-label="Dismiss message body error"
					className="rounded-md p-1 text-muted-foreground hover:bg-muted hover:text-foreground transition-colors"
				>
					<X className="size-4" aria-hidden="true" />
				</button>
			</div>
		</div>
	);
};
