import { FailureAlert } from "@remit/ui";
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
		<FailureAlert
			data-testid="message-body-error-banner"
			data-reason={reason}
			title={title}
			error={detail}
			onRetry={onRetry}
			onDismiss={() => setDismissed(true)}
		/>
	);
};
