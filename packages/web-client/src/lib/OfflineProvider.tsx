import { Banner, Button, ConfirmDialog } from "@remit/ui";
import type { QueryClient } from "@tanstack/react-query";
import {
	type FC,
	type ReactNode,
	useEffect,
	useState,
	useSyncExternalStore,
} from "react";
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
	const state = useSyncExternalStore(runtime.subscribe, runtime.snapshot);
	// A remembered binding or the first verified session admits the app past
	// the online gate for this whole document. A later check never remounts it.
	const [bound, setBound] = useState(() => !!runtime.state.partition);
	if (!bound && state.verified && state.partition) setBound(true);
	const [failed, setFailed] = useState(false);
	useEffect(() => {
		runtime.start(client).catch(() => {
			setFailed(true);
		});
	}, [runtime, client]);
	if (failed)
		return (
			<OfflineStartupFailure
				onRemove={() => {
					return runtime.removeDownloadsAndReload();
				}}
			/>
		);
	if (!bound || !isAppNavigation(new URL(window.location.href)))
		return (
			<Gate>
				<AdmittedByGate runtime={runtime}>{children}</AdmittedByGate>
			</Gate>
		);
	return children;
};

/** A gate that signs in without a reload admits the app after a refused check; check again. */
const AdmittedByGate = ({
	runtime,
	children,
}: {
	runtime: OfflineRuntime;
	children: ReactNode;
}) => {
	useEffect(() => {
		void (runtime.checking ?? Promise.resolve(true)).then(() => {
			if (runtime.state.session?.status === "signedOut") void runtime.verify();
		});
	}, [runtime]);
	return children;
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
