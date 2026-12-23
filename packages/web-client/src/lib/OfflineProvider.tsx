import { Button, ConfirmPrompt, FailureAlert } from "@remit/ui";
import { type FC, type ReactNode, useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { useErrorBanners } from "../components/ui/error-banner-context";
import { formatErrorDetail } from "../components/ui/error-banners";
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
	const [startupFailed, setStartupFailed] = useState(false);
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
		void runtime.start().catch(() => setStartupFailed(true));
	}, [runtime]);
	if (startupFailed)
		return (
			<OfflineStartupFailure
				onRemove={() => runtime.removeDownloadsAndReload()}
			/>
		);
	return isAppPath(window.location.pathname) ? (
		children
	) : (
		<Gate>{children}</Gate>
	);
};

export function OfflineStartupFailure({
	onRemove,
}: {
	onRemove(): void | Promise<void>;
}) {
	const [removeFailed, setRemoveFailed] = useState(false);
	const remove = async () => {
		try {
			await onRemove();
		} catch {
			setRemoveFailed(true);
		}
	};
	const { t } = useTranslation("common", { useSuspense: false });
	return (
		<div className="mx-auto max-w-lg space-y-4 p-6">
			<FailureAlert
				title={
					removeFailed
						? t(
								"offlineStorage.removeFailed",
								"Downloads could not be removed. Try again.",
							)
						: t(
								"offlineStorage.startupFailed",
								"Downloaded mail could not be opened. Remove downloads on this device to reopen the app.",
							)
				}
			/>
			<Button variant="secondary" onClick={() => void remove()}>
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
