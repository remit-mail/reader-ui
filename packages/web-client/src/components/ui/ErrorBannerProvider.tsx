import { NoticePlaces, PageBanner } from "@remit/ui";
import { type ReactNode, useCallback, useMemo, useState } from "react";
import { bannerReportHref, ErrorBannerContext } from "./error-banner-context";
import {
	appendBanner,
	type BannerEntry,
	buildEntry,
	dismissBanner,
	type PushErrorInput,
} from "./error-banners.js";

let pushed = 0;

export const ErrorBannerProvider = ({ children }: { children: ReactNode }) => {
	const [errors, setErrors] = useState<BannerEntry[]>([]);

	const pushError = useCallback((input: PushErrorInput): string => {
		const entry = buildEntry(
			input,
			`banner-${pushed++}`,
			bannerReportHref(input),
		);
		setErrors((current) => appendBanner(current, entry));
		return entry.id;
	}, []);

	const dismissError = useCallback((id: string) => {
		setErrors((current) => dismissBanner(current, id));
	}, []);

	const clearAll = useCallback(() => {
		setErrors([]);
	}, []);

	const value = useMemo(
		() => ({ errors, pushError, dismissError, clearAll }),
		[errors, pushError, dismissError, clearAll],
	);

	return (
		<ErrorBannerContext.Provider value={value}>
			<NoticePlaces>
				<PageBanner entries={errors} onDismiss={dismissError} />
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
