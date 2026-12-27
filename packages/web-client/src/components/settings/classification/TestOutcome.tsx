import type {
	RemitImapClassificationField,
	RemitImapClassificationTestResponse,
} from "@remit/api-http-client/types.gen.ts";
import {
	Alert,
	AlertDescription,
	AlertTitle,
	Button,
	FailureAlert,
} from "@remit/ui";
import { CircleCheck } from "@remit/ui/icons";
import {
	classificationReportHref,
	testFailureHeadline,
} from "../../../lib/classification";

const FIELD_FIX_LABEL: Record<RemitImapClassificationField, string> = {
	ApiKey: "Replace key",
	Model: "Fix the model",
	BaseUrl: "Fix the base URL",
};

export function TestOutcome({
	result,
	presetLabel,
	onFix,
	shown,
}: {
	result: RemitImapClassificationTestResponse;
	presetLabel: string;
	/** Without it no field of the form can put it right. */
	onFix?: (field: RemitImapClassificationField) => void;
	shown?: Record<RemitImapClassificationField, boolean>;
}) {
	if (result.state === "Passed") {
		return (
			<Alert role="status" className="*:[svg]:text-success">
				<CircleCheck aria-hidden="true" />
				<AlertTitle>Test passed in {result.latencyMs} ms</AlertTitle>
				<AlertDescription>
					Sample message labelled {result.label},{" "}
					{Math.round(result.confidence * 100)}% confident.
				</AlertDescription>
			</Alert>
		);
	}
	const headline = testFailureHeadline(result);
	const field = result.field;
	return (
		<FailureAlert
			title={headline}
			error={`${result.fix} Nothing changed: classification stays as it was.`}
			reportHref={classificationReportHref(
				`Test of ${presetLabel} failed`,
				`${headline}. ${result.kind}. ${result.fix}`,
			)}
		>
			{field !== undefined && shown?.[field] && (
				<Button size="sm" variant="secondary" onClick={() => onFix?.(field)}>
					{FIELD_FIX_LABEL[field]}
				</Button>
			)}
		</FailureAlert>
	);
}
