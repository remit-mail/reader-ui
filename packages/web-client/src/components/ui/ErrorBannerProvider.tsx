import { NoticePlaces, PageBanner } from "@remit/ui";
import { type ReactNode, useCallback, useMemo, useState } from "react";
import { bannerReportHref, ErrorBannerContext } from "./error-banner-context";
import {
	appendBanner,
	type BannerEntry,
	buildEntry,
	dismissBanner,
	type PushErrorInput,
	solveBanners,
	type Wanted,
} from "./error-banners.js";

let pushed = 0;

const entryOf = (input: PushErrorInput, id: string): BannerEntry =>
	buildEntry(input, id, bannerReportHref(input));

export const ErrorBannerProvider = ({ children }: { children: ReactNode }) => {
	const [errors, setErrors] = useState<BannerEntry[]>([]);

	const pushError = useCallback((input: PushErrorInput): string => {
		const entry = entryOf(input, `banner-${pushed++}`);
		setErrors((current) => appendBanner(current, entry));
		return entry.id;
	}, []);

	const dismissError = useCallback((id: string) => {
		setErrors((current) => dismissBanner(current, id));
	}, []);

	const solved = useCallback(
		(wanted: Wanted, ids: readonly (string | undefined)[]) => {
			setErrors((current) => solveBanners(current, wanted, ids, entryOf));
		},
		[],
	);

	const clearAll = useCallback(() => {
		setErrors([]);
	}, []);

	const value = useMemo(
		() => ({ errors, pushError, dismissError, solved, clearAll }),
		[errors, pushError, dismissError, solved, clearAll],
	);

	return (
		<ErrorBannerContext.Provider value={value}>
			<NoticePlaces>
				<PageBanner
					entries={errors}
					onDismiss={(id) => {
						errors.find((entry) => entry.id === id)?.onClose?.();
						dismissError(id);
					}}
				/>
				{children}
			</NoticePlaces>
		</ErrorBannerContext.Provider>
	);
};

/** The column that fills the window, and the page banner. */
export const AppPage = ({ children }: { children: ReactNode }) => (
	<div className="flex h-dvh max-h-full flex-col">
		<ErrorBannerProvider>{children}</ErrorBannerProvider>
	</div>
);
