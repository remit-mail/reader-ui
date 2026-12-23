import { Button, cn, DrawerRow } from "@remit/ui";
import { Download, X } from "@remit/ui/icons";
import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { useInstall } from "./InstallProvider";

/** The offer to install, with its dismiss button. */
function InstallOffer({
	className,
	children,
}: {
	className?: string;
	children: (offer: { title: string; install: () => void }) => ReactNode;
}) {
	const state = useInstall();
	const { t } = useTranslation("common", { useSuspense: false });
	if (!state?.available || state.dismissed) return null;
	return (
		<div className={cn("flex items-center", className)}>
			{children({
				title: t("install.title", "Install app"),
				install: state.install,
			})}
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

/** The offer as the last rows of the phone's folder drawer show it. */
export function InstallAppRow({ onInstall }: { onInstall: () => void }) {
	return (
		<InstallOffer>
			{({ title, install }) => (
				<DrawerRow
					icon={<Download />}
					label={title}
					onClick={() => {
						install();
						onInstall();
					}}
				/>
			)}
		</InstallOffer>
	);
}

export function InstallApp() {
	return (
		<InstallOffer className="px-2 py-1">
			{({ title, install }) => (
				<Button
					variant="ghost"
					className="min-h-11 flex-1 justify-start"
					onClick={install}
				>
					<Download />
					{title}
				</Button>
			)}
		</InstallOffer>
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
