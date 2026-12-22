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

export function OfflineStorageRow({
	offline,
	onToggleOffline,
	usage,
	onRemove,
	refreshOff,
	onDisableRefresh,
}: {
	offline: boolean;
	onToggleOffline(): void;
	usage?: number;
	onRemove?(): void;
	refreshOff?: boolean;
	onDisableRefresh?(): void;
}) {
	const { t } = useTranslation("common", { useSuspense: false });
	const id = useId();
	const toggle = (
		<Field orientation="horizontal" className="w-auto">
			<Checkbox
				id={id}
				aria-describedby={`${id}-hint`}
				checked={offline}
				onCheckedChange={onToggleOffline}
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
	if (!offline)
		return <div className="border-b border-border pb-4 mb-4">{toggle}</div>;
	return (
		<div className="flex flex-wrap items-center justify-between gap-4 border-b border-border pb-4 mb-4">
			{toggle}
			<p className="text-dense text-muted-foreground">
				{t("offlineStorage.usage", {
					defaultValue: "Downloaded mail: {{usage}} MiB used",
					usage: ((usage ?? 0) / 1048576).toFixed(1),
				})}
			</p>
			{refreshOff === true ? (
				<p className="text-dense text-muted-foreground">
					{t("offlineStorage.refreshOff", "Background refresh is off")}
				</p>
			) : refreshOff === false && onDisableRefresh ? (
				<Button variant="secondary" onClick={onDisableRefresh}>
					{t("offlineStorage.disableRefresh", "Turn off background refresh")}
				</Button>
			) : null}
			<Button variant="secondary" onClick={onRemove}>
				{t("offlineStorage.remove", "Remove downloads")}
			</Button>
		</div>
	);
}

export function OfflineStorageSettings() {
	const runtime = getOfflineRuntime();
	if (runtime) return <Storage runtime={runtime} />;
	return readOfflineChoice() === "no" ? (
		<OfflineStorageRow
			offline={false}
			onToggleOffline={() => void chooseOffline("yes")}
		/>
	) : null;
}

function Storage({ runtime }: { runtime: OfflineRuntime }) {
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
		<OfflineStorageRow
			offline
			onToggleOffline={() => {
				void chooseOffline("no").catch(runtime.report);
			}}
			usage={usage}
			refreshOff={refreshIsOff}
			onDisableRefresh={() => {
				void disableBackgroundRefresh()
					.then(() => setRefreshIsOff(true))
					.catch(runtime.report);
			}}
			onRemove={() => {
				void runtime.removeDownloadsAndReload().catch(runtime.report);
			}}
		/>
	);
}
