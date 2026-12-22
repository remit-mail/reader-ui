import { FailureAlert, formatErrorMessage } from "@remit/ui";
import { getErrorStatus } from "../../lib/error-classifier";

interface FilterActionErrorProps {
	title: string;
	error: unknown;
	onRetry: () => void;
	reportHref: (message: string) => string;
}

const isRefusal = (error: unknown): boolean => {
	const status = getErrorStatus(error);
	return status !== undefined && status >= 400 && status < 500;
};

export function FilterActionError({
	title,
	error,
	onRetry,
	reportHref,
}: FilterActionErrorProps) {
	return (
		<FailureAlert
			title={title}
			error={error}
			onRetry={isRefusal(error) ? undefined : onRetry}
			reportHref={reportHref(formatErrorMessage(error))}
		/>
	);
}
