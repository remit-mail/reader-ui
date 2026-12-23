import { Button, DrawerRow } from "@remit/ui";
import { Download, X } from "@remit/ui/icons";
import { useTranslation } from "react-i18next";
import { useInstall } from "./InstallProvider";

/** The offer as the last rows of the phone's folder drawer show it. */
export function InstallAppRow({ onInstall }: { onInstall: () => void }) {
	const state = useInstall();
	const { t } = useTranslation("common", { useSuspense: false });
	if (!state?.available || state.dismissed) return null;
	return (
		<div className="flex items-center">
			<DrawerRow
				icon={<Download />}
				label={t("install.title", "Install app")}
				onClick={() => {
					state.install();
					onInstall();
				}}
			/>
			<Button
				variant="ghost"
				size="icon-lg"
				className="size-11"
				aria-label={t("install.dismiss", "Dismiss install option")}
				onClick={state.dismiss}
			>
				<X />
			</Button>
		</div>
	);
}

export function InstallApp() {
	const state = useInstall();
	const { t } = useTranslation("common", { useSuspense: false });
	if (!state?.available || state.dismissed) return null;
	return (
		<div className="flex items-center px-2 py-1">
			<Button
				variant="ghost"
				className="min-h-11 flex-1 justify-start"
				onClick={state.install}
			>
				<Download />
				{t("install.title", "Install app")}
			</Button>
			<Button
				variant="ghost"
				size="icon-lg"
				className="size-11"
				aria-label={t("install.dismiss", "Dismiss install option")}
				onClick={state.dismiss}
			>
				<X />
			</Button>
		</div>
	);
}

export function InstallSettings() {
	const state = useInstall();
	const { t } = useTranslation("common", { useSuspense: false });
	if (!state?.dismissed) return null;
	return (
		<div className="space-y-2 border-b border-border pb-4 mb-4">
			<p className="text-dense text-muted-foreground">
				{t("install.hidden", "The install option is hidden on this device.")}
			</p>
			<Button variant="secondary" onClick={state.restore}>
				{t("install.restore", "Show install option again")}
			</Button>
		</div>
	);
}
