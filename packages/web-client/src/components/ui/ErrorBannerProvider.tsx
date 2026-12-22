import { PageBanner, type PageBannerEntry } from "@remit/ui";
import {
	type ReactNode,
	useCallback,
	useEffect,
	useMemo,
	useState,
} from "react";
import { useTranslation } from "react-i18next";
import { OFFLINE_ERROR_EVENT } from "../../lib/offline-error";
import { bannerWayOut, ErrorBannerContext } from "./error-banner-context";
import {
	appendBanner,
	buildEntry,
	dismissBanner,
	formatErrorDetail,
	type PushErrorInput,
} from "./error-banners.js";

let pushed = 0;

/** Renders the banner above its children, so they share a column with it. */
export const ErrorBannerProvider = ({ children }: { children: ReactNode }) => {
	const { t } = useTranslation("common", { useSuspense: false });
	const [errors, setErrors] = useState<PageBannerEntry[]>([]);

	const pushError = useCallback((input: PushErrorInput): string => {
		const entry = buildEntry(
			{ ...input, action: bannerWayOut(input) },
			`banner-${pushed++}`,
			Date.now(),
		);
		setErrors((current) => appendBanner(current, entry));
		return entry.id;
	}, []);

	useEffect(() => {
		const report = (event: Event) => {
			const error = (event as CustomEvent<unknown>).detail;
			pushError({
				title: t("offlineStorage.failed", "Downloads could not be updated"),
				detail: formatErrorDetail(error),
				error,
			});
		};
		window.addEventListener(OFFLINE_ERROR_EVENT, report);
		return () => window.removeEventListener(OFFLINE_ERROR_EVENT, report);
	}, [pushError, t]);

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
			<PageBanner entries={errors} onDismiss={dismissError} />
			{children}
		</ErrorBannerContext.Provider>
	);
};
