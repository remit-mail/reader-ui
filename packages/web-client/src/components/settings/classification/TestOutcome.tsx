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
	fix,
}: {
	result: RemitImapClassificationTestResponse;
	presetLabel: string;
	/** For a form with fields: which of them it shows, and the way to one. */
	fix?: {
		shown: Record<RemitImapClassificationField, boolean>;
		onFix: (field: RemitImapClassificationField) => void;
	};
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
			{field !== undefined && fix?.shown[field] && (
				<Button size="sm" variant="secondary" onClick={() => fix.onFix(field)}>
					{FIELD_FIX_LABEL[field]}
				</Button>
			)}
		</FailureAlert>
	);
}
