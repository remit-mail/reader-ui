import { Button, ConfirmPrompt, FailureAlert } from "@remit/ui";
import { type FC, type ReactNode, useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { useErrorBanners } from "../components/ui/error-banner-context";
import { formatErrorDetail } from "../components/ui/error-banners";
import { buildBugReportContext, buildGitHubIssueUrl } from "./bug-report";
import type { OfflineChoice } from "./offline-choice";
import type { OfflineRuntime } from "./offline-runtime";
import { isAppPath } from "./pwa-protocol";

export const OfflineProvider = ({
	runtime,
	gate: Gate,
	children,
}: {
	runtime: OfflineRuntime;
	gate: FC<{ children: ReactNode }>;
	children: ReactNode;
}) => {
	const { pushError, clearAll } = useErrorBanners();
	const { t } = useTranslation("common", { useSuspense: false });
	const [startupFailed, setStartupFailed] = useState<{ error: unknown }>();
	useEffect(() => {
		if (startupFailed) return;
		return runtime.attachReporter((error) =>
			pushError({
				title: t("offlineStorage.failed", "Downloads could not be updated"),
				detail: formatErrorDetail(error),
				error,
			}),
		);
	}, [runtime, startupFailed, pushError, t]);
	useEffect(() => {
		// The failure replaces the app, and the banner would cover it.
		if (startupFailed) clearAll();
	}, [startupFailed, clearAll]);
	useEffect(() => {
		void runtime.start().catch((error) => setStartupFailed({ error }));
	}, [runtime]);
	if (startupFailed)
		return (
			<OfflineStartupFailure
				error={startupFailed.error}
				onRemove={() => runtime.removeDownloadsAndReload()}
			/>
		);
	return isAppPath(window.location.pathname) ? (
		children
	) : (
		<Gate>{children}</Gate>
	);
};

/**
 * The errors here come from the browser's storage or are the app's own words, so
 * they hold no mail. The console's errors can quote a mail and stay out.
 */
const startupReportHref = (
	title: string,
	error: unknown,
	startupError: unknown,
): string =>
	buildGitHubIssueUrl({
		...buildBugReportContext({
			title: `Bug: ${title}`,
			errorMessage:
				error === startupError
					? String(error)
					: `${error}\n\nAt startup: ${startupError}`,
			stack: error instanceof Error ? error.stack : undefined,
		}),
		recentErrors: ["Left out, because they can quote a mail."],
	});

export function OfflineStartupFailure({
	error: startupError,
	onRemove,
}: {
	error: unknown;
	onRemove(): Promise<void>;
}) {
	const [removeFailed, setRemoveFailed] = useState<{ error: unknown }>();
	const { t } = useTranslation("common", { useSuspense: false });
	const { error } = removeFailed ?? { error: startupError };
	const title = removeFailed
		? t(
				"offlineStorage.removeFailed",
				"Downloads could not be removed. Try again.",
			)
		: t(
				"offlineStorage.startupFailed",
				"Downloaded mail could not be opened. Remove downloads on this device to reopen the app.",
			);
	const reportHref = useMemo(
		() => startupReportHref(title, error, startupError),
		[title, error, startupError],
	);
	return (
		<div className="mx-auto max-w-lg space-y-4 p-6">
			<FailureAlert
				title={title}
				error={formatErrorDetail(error) ?? String(error)}
				reportHref={reportHref}
			/>
			<Button
				variant="secondary"
				onClick={() =>
					void onRemove().catch((error) => setRemoveFailed({ error }))
				}
			>
				{t("offlineStorage.removeAndReload", "Remove downloads and reload")}
			</Button>
		</div>
	);
}

export function OfflineChoicePrompt({
	onChoose,
}: {
	onChoose(choice: OfflineChoice): void;
}) {
	const { t } = useTranslation("common", { useSuspense: false });
	return (
		<ConfirmPrompt
			isOpen
			title={t(
				"offlineStorage.ask",
				"Do you want Remit to make your email available offline?",
			)}
			description={t(
				"offlineStorage.askHint",
				"Remit keeps the mail you read in this browser. You can change this in Settings.",
			)}
			confirmLabel={t("offlineStorage.askYes", "Yes")}
			cancelLabel={t("offlineStorage.askNo", "No")}
			onConfirm={() => onChoose("yes")}
			onCancel={() => onChoose("no")}
		/>
	);
}
