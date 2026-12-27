import {
	Button,
	Checkbox,
	Field,
	FieldContent,
	FieldDescription,
	FieldLabel,
} from "@remit/ui";
import { useEffect, useId, useState, useSyncExternalStore } from "react";
import { useTranslation } from "react-i18next";
import {
	disableBackgroundRefresh,
	supportsBackgroundRefresh,
} from "../../lib/background-refresh";
import { chooseOffline, readOfflineChoice } from "../../lib/offline-choice";
import {
	getOfflineRuntime,
	type OfflineRuntime,
} from "../../lib/offline-runtime";
import { refreshOff } from "../../lib/offline-store";
import { useOfflineSupport } from "../../lib/offline-support";
import { getRuntimeConfig } from "../../runtime-config";

function OfflineToggle({
	offline,
	onToggle,
}: {
	offline: boolean;
	onToggle(): void;
}) {
	const { t } = useTranslation("common", { useSuspense: false });
	const id = useId();
	return (
		<Field orientation="horizontal" className="w-auto">
			<Checkbox
				id={id}
				aria-describedby={`${id}-hint`}
				checked={offline}
				onCheckedChange={onToggle}
			/>
			<FieldContent>
				<FieldLabel htmlFor={id}>
					{t("offlineStorage.offline", "Make email available offline")}
				</FieldLabel>
				<FieldDescription id={`${id}-hint`}>
					{t(
						"offlineStorage.offlineHint",
						"Applies to this browser. Turning it off removes downloaded mail.",
					)}
				</FieldDescription>
			</FieldContent>
		</Field>
	);
}

export function OfflineStorageSettings() {
	const runtime = getOfflineRuntime();
	const supported = useOfflineSupport();
	if (runtime) return <Storage runtime={runtime} />;
	if (supported === undefined) return null;
	if (!supported) return <OfflineUnavailable />;
	return readOfflineChoice() === "no" ? (
		<div className="border-b border-border pb-4 mb-4">
			<OfflineToggle
				offline={false}
				onToggle={() => void chooseOffline("yes")}
			/>
		</div>
	) : null;
}

/** What this browser needs first. A failure that Remit can't explain stays quiet. */
function OfflineUnavailable() {
	const { t } = useTranslation("common", { useSuspense: false });
	const missing = !window.isSecureContext
		? t(
				"offlineStorage.needsHttps",
				"To read mail without a connection, this server needs https.",
			)
		: getRuntimeConfig().tlsMode === "internal" &&
			t(
				"offlineStorage.needsTrust",
				"To read mail without a connection, this browser first has to trust the certificate of this server, which you can download below.",
			);
	return (
		missing && (
			<p className="border-b border-border pb-4 mb-4 text-dense text-muted-foreground">
				{missing}
			</p>
		)
	);
}

function Storage({ runtime }: { runtime: OfflineRuntime }) {
	const { t } = useTranslation("common", { useSuspense: false });
	const { usage } = useSyncExternalStore(runtime.subscribe, runtime.snapshot);
	const [refreshIsOff, setRefreshIsOff] = useState<boolean>();
	useEffect(() => {
		if (supportsBackgroundRefresh())
			void refreshOff().then(setRefreshIsOff).catch(runtime.report);
	}, [runtime]);
	useEffect(() => {
		void runtime.storage().catch(runtime.report);
	}, [runtime]);
	return (
		<div className="flex flex-wrap items-center justify-between gap-4 border-b border-border pb-4 mb-4">
			<OfflineToggle
				offline
				onToggle={() => {
					void chooseOffline("no").catch(runtime.report);
				}}
			/>
			<p className="text-dense text-muted-foreground">
				{t("offlineStorage.usage", {
					defaultValue: "Storage used by this app: {{usage}} MiB",
					usage: ((usage ?? 0) / 1048576).toFixed(1),
				})}
			</p>
			{refreshIsOff === true && (
				<p className="text-dense text-muted-foreground">
					{t("offlineStorage.refreshOff", "Background refresh is off")}
				</p>
			)}
			{refreshIsOff === false && (
				<Button
					variant="secondary"
					onClick={() => {
						void disableBackgroundRefresh()
							.then(() => setRefreshIsOff(true))
							.catch(runtime.report);
					}}
				>
					{t("offlineStorage.disableRefresh", "Turn off background refresh")}
				</Button>
			)}
			<Button
				variant="secondary"
				onClick={() => {
					void runtime.removeDownloadsAndReload().catch(runtime.report);
				}}
			>
				{t("offlineStorage.remove", "Remove downloads")}
			</Button>
		</div>
	);
}
