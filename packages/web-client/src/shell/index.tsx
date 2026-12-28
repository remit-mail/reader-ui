import { onlineManager, QueryClientProvider } from "@tanstack/react-query";
import { ReactQueryDevtools } from "@tanstack/react-query-devtools";
import { RouterProvider } from "@tanstack/react-router";
import { Fragment, type ReactNode, StrictMode, useEffect } from "react";
import { type AuthProvider, AuthProviderProvider } from "../auth/provider";
import { InstallProvider } from "../components/install/InstallProvider";
import { AppShellSkeleton } from "../components/layout/AppShellSkeleton";
import { AppPage } from "../components/ui/ErrorBannerProvider";
import { FatalErrorScreen } from "../components/ui/FatalErrorOverlay";
import { install as installConsoleErrorCatcher } from "../lib/console-errors";
import { reportFatalError, setFatalErrorTelemetry } from "../lib/fatal-error";
import { OfflineChoicePrompt, OfflineProvider } from "../lib/OfflineProvider";
import {
	chooseOffline,
	leaveWhenHostHasNoWorker,
	readOfflineChoice,
} from "../lib/offline-choice";
import {
	installOfflineRuntime,
	type OfflineOptions,
} from "../lib/offline-runtime";
import {
	installOfflineSupport,
	useOfflineSupport,
} from "../lib/offline-support";
import { installPwaUpdateCoordinator } from "../lib/pwa-update";
import { initRum } from "../lib/rum-adapter";
import {
	checkSession,
	forgetEarlierSignOut,
	hasEarlierSignOut,
	installSession,
	SIGN_OUT_FAILED,
	sessionSignal,
	signOut,
} from "../lib/session";
import { installStaleBuildReload } from "../lib/stale-build";
import { TelemetryContext } from "../lib/telemetry-context";
import { installThemeSync } from "../lib/theme";
import { createAppRouter } from "../router";
import { getRuntimeConfig } from "../runtime-config";
import { SettingsProvider, type SettingsSlot } from "../settings-slots";
import "../lib/i18n";
import { createAppRoot } from "./app-root";
import { createShellQueryClient } from "./query-client";
import "../index.css";
import { installPwaBuildObservation } from "../lib/client";

export interface MountOptions {
	/** The identity system this build composes. */
	authProvider: AuthProvider;
	/**
	 * Durable tenant downloads the host offers; each browser opts in once.
	 * The host supplies the session endpoint.
	 */
	offline?: OfflineOptions;
	/** Settings sections the host adds, each at `/settings/<id>`. */
	settingsSlots?: SettingsSlot[];
	/** Host People administration URL, replacing the self-host People panel. */
	peopleDestinationUrl?: string;
	/** Element to mount into. Defaults to `#root`. */
	rootElementId?: string;
}

/**
 * Boot the web client against a composed auth provider. This is the app shell:
 * providers, router, telemetry, and the global fail-fast query wiring — every
 * primitive a deployment shares, with the identity system supplied by the
 * distributor rather than baked in.
 */

export const mountApp = ({
	authProvider,
	offline,
	settingsSlots = [],
	peopleDestinationUrl,
	rootElementId = "root",
}: MountOptions): void => {
	installConsoleErrorCatcher();
	installThemeSync();
	authProvider.configure();

	const telemetry = initRum();
	// Plug the live telemetry adapter into the single fatal-error seam.
	setFatalErrorTelemetry(telemetry);

	// The host offers offline mail; this browser opts in once.
	const offlineChoice = offline && readOfflineChoice();
	const offlineRuntime = installOfflineRuntime(
		offlineChoice === "yes" ? offline : undefined,
	);

	onlineManager.setOnline(navigator.onLine);
	const queryClient = createShellQueryClient(!!offlineRuntime);

	const router = createAppRouter(queryClient, telemetry);
	for (const slot of settingsSlots) {
		if (Object.hasOwn(router.routesByPath, `/settings/${slot.id}`)) {
			throw new Error(
				`Settings slot "${slot.id}" collides with a built-in settings section`,
			);
		}
	}
	telemetry.recordPageView(window.location.pathname);

	const rootElement = document.getElementById(rootElementId);
	if (!rootElement) {
		throw new Error(`Root element not found: #${rootElementId}`);
	}

	const Provider = authProvider.Provider ?? Fragment;
	const Gate = authProvider.SessionGate ?? Fragment;
	const app = <RouterProvider router={router} />;
	const page = <AppPage>{app}</AppPage>;

	const root = createAppRoot(rootElement);
	let registration: Promise<boolean> | undefined;
	installSession({
		getToken: authProvider.getToken,
		renewOnce: authProvider.renewOnce,
		signOut: authProvider.signOut,
		afterSignOut: authProvider.afterSignOut,
		signInUrl: authProvider.signInUrl ?? "/",
		sessionUrl: offline?.sessionUrl,
		stop: async () => {
			await queryClient.cancelQueries();
			queryClient.clear();
			root.unmount();
			await registration;
		},
	});
	if (hasEarlierSignOut()) {
		root.render(<AppShellSkeleton />);
		void signOut()
			.catch((cause) => {
				const fatal = reportFatalError(new Error(SIGN_OUT_FAILED, { cause }));
				root.render(<FatalErrorScreen fatal={fatal} />);
			})
			.finally(forgetEarlierSignOut);
		return;
	}
	const pendingWrites = () => queryClient.isMutating() > 0;
	const reloadWhenStale = () =>
		installStaleBuildReload(pendingWrites, sessionSignal);
	if (
		import.meta.env.PROD &&
		typeof __REMIT_PWA_ENABLED__ !== "undefined" &&
		__REMIT_PWA_ENABLED__ &&
		"serviceWorker" in navigator
	) {
		installPwaBuildObservation();
		registration = installPwaUpdateCoordinator(
			pendingWrites,
			telemetry,
			sessionSignal,
		);
		void registration.then((registered) => {
			if (registered) void leaveWhenHostHasNoWorker();
			else reloadWhenStale();
		});
	} else {
		reloadWhenStale();
	}
	if (offline) installOfflineSupport(registration ?? Promise.resolve(false));
	root.render(
		<StrictMode>
			<TelemetryContext.Provider value={telemetry}>
				<QueryClientProvider client={queryClient}>
					<AuthProviderProvider value={authProvider}>
						<SettingsProvider value={{ settingsSlots, peopleDestinationUrl }}>
							<InstallProvider>
								<Provider>
									{offlineRuntime ? (
										<AppPage>
											<OfflineProvider runtime={offlineRuntime} gate={Gate}>
												{app}
											</OfflineProvider>
										</AppPage>
									) : (
										<Gate>
											{offline && <SessionCheck />}
											{offline && !offlineChoice ? (
												<OfflineQuestion>{page}</OfflineQuestion>
											) : (
												page
											)}
										</Gate>
									)}
									{!import.meta.env.PROD &&
										!getRuntimeConfig().disableDevtools && (
											<ReactQueryDevtools initialIsOpen={false} />
										)}
								</Provider>
							</InstallProvider>
						</SettingsProvider>
					</AuthProviderProvider>
				</QueryClientProvider>
			</TelemetryContext.Provider>
		</StrictMode>,
	);
};

export type { SettingsSlot } from "../settings-slots";

/** The question comes before the app, but only where the answer can be Yes. */
const OfflineQuestion = ({ children }: { children: ReactNode }) => {
	const supported = useOfflineSupport();
	if (supported === undefined) return <AppShellSkeleton />;
	if (!supported) return children;
	return (
		<OfflineChoicePrompt
			onChoose={(choice) => void chooseOffline(choice, { first: true })}
		/>
	);
};

const SessionCheck = () => {
	useEffect(() => {
		const check = () => {
			if (document.visibilityState === "visible") void checkSession();
		};
		check();
		window.addEventListener("online", check, { signal: sessionSignal });
		document.addEventListener("visibilitychange", check, {
			signal: sessionSignal,
		});
		return () => {
			window.removeEventListener("online", check);
			document.removeEventListener("visibilitychange", check);
		};
	}, []);
	return null;
};
