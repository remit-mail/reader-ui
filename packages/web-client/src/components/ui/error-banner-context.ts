import type { PageBannerEntry } from "@remit/ui";
import { createContext, useContext } from "react";
import {
	buildBugReportContext,
	buildGitHubIssueUrl,
} from "../../lib/bug-report";
import type { PushErrorInput, Wanted } from "./error-banners.js";

export interface ErrorBannerContextValue {
	errors: PageBannerEntry[];
	pushError: (input: PushErrorInput) => string;
	dismissError: (id: string) => void;
	/** Takes down what failed before for `ids`, now that it is done or asked anew. */
	solved: (wanted: Wanted, ids: readonly (string | undefined)[]) => void;
	clearAll: () => void;
}

export const ErrorBannerContext = createContext<
	ErrorBannerContextValue | undefined
>(undefined);

/**
 * The report link of every failure banner. A soft failure is still a failure the
 * user could not prevent and cannot diagnose, and a banner offering only
 * "Dismiss" is a dead end — the fatal screen has carried a prefilled report
 * since issue #55 and the soft surface never did. The report is seeded from
 * the banner it belongs to, so it names the failure instead of asking the
 * user to describe it, and it carries the same breadcrumbs — failing request,
 * navigation, console — the fatal report does.
 *
 * A caller that already has a better way out keeps it, and a warning gets none:
 * it is not a failure to report.
 */
export const bannerReportHref = (input: PushErrorInput): string | undefined => {
	if (input.action || input.isNoFault) return undefined;
	if ((input.severity ?? "error") !== "error") return undefined;
	const detail = input.reportDetail ?? input.detail;
	return buildGitHubIssueUrl(
		buildBugReportContext({
			title: `Bug: ${input.title}`,
			errorMessage: detail ? `${input.title} — ${detail}` : input.title,
			stack: input.error instanceof Error ? input.error.stack : undefined,
		}),
	);
};

export const useErrorBanners = (): ErrorBannerContextValue => {
	const context = useContext(ErrorBannerContext);
	if (!context) {
		throw new Error(
			"useErrorBanners must be used within an ErrorBannerProvider",
		);
	}
	return context;
};
