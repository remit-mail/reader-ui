import { Banner, Button, ConfirmDialog } from "@remit/ui";
import type { QueryClient } from "@tanstack/react-query";
import { type FC, type ReactNode, useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import type { OfflineChoice } from "./offline-choice";
import type { OfflineRuntime } from "./offline-runtime";
import { isAppNavigation } from "./pwa-protocol";

export const OfflineProvider = ({
	runtime,
	client,
	gate: Gate,
	children,
}: {
	runtime: OfflineRuntime;
	client: QueryClient;
	gate: FC<{ children: ReactNode }>;
	children: ReactNode;
}) => {
	const [startupFailed, setStartupFailed] = useState(false);
	useEffect(() => {
		const frame = requestAnimationFrame(() => {
			afterPaint = requestAnimationFrame(() => {
				void runtime.start(client).catch(() => setStartupFailed(true));
			});
		});
		let afterPaint = 0;
		return () => {
			cancelAnimationFrame(frame);
			cancelAnimationFrame(afterPaint);
		};
	}, [runtime, client]);
	if (startupFailed)
		return (
			<OfflineStartupFailure
				onRemove={() => runtime.removeDownloadsAndReload()}
			/>
		);
	return isAppNavigation(new URL(window.location.href)) ? (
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
			<Banner tone="danger">
				{removeFailed
					? t(
							"offlineStorage.removeFailed",
							"Downloads could not be removed. Try again.",
						)
					: t(
							"offlineStorage.startupFailed",
							"Downloaded mail could not be opened. Remove downloads on this device to reopen the app.",
						)}
			</Banner>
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
		<ConfirmDialog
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
