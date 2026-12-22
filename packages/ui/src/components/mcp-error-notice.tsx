import { FailureAlert } from "./failure-alert.js";
import type { McpPageError } from "./mcp-page.js";

export interface McpErrorNoticeProps {
	error: McpPageError;
}

export function McpErrorNotice({ error }: McpErrorNoticeProps) {
	return (
		<FailureAlert
			title={error.message}
			error={error.fix}
			reportHref={error.reportUrl}
		/>
	);
}
