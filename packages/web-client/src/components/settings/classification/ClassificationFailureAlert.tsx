import { FailureAlert, formatErrorMessage } from "@remit/ui";
import { classificationReportHref } from "../../../lib/classification";

export interface ClassificationFailure {
	title: string;
	error: unknown;
}

export function ClassificationFailureAlert({
	failure,
	onRetry,
}: {
	failure: ClassificationFailure;
	onRetry?: () => void;
}) {
	return (
		<FailureAlert
			title={failure.title}
			error={failure.error}
			reportHref={classificationReportHref(
				failure.title,
				formatErrorMessage(failure.error),
			)}
			onRetry={onRetry}
		/>
	);
}
