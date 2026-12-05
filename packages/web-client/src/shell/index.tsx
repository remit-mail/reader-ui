import {
	MutationCache,
	QueryCache,
	QueryClient,
	QueryClientProvider,
} from "@tanstack/react-query";
import { ReactQueryDevtools } from "@tanstack/react-query-devtools";
import { RouterProvider } from "@tanstack/react-router";
import { Fragment, StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { installAuthInterceptor } from "../auth/auth-interceptor";
import { type AuthProvider, AuthProviderProvider } from "../auth/provider";
import { InstallProvider } from "../components/install/InstallProvider";
import { install as installConsoleErrorCatcher } from "../lib/console-errors";
import { escalate } from "../lib/escalate";
import { setFatalErrorTelemetry } from "../lib/fatal-error";
import { NetworkError } from "../lib/network-error";
import { OfflineChoicePrompt, OfflineProvider } from "../lib/OfflineProvider";
import { chooseOffline, readOfflineChoice } from "../lib/offline-choice";
import {
	getOfflineRuntime,
	installOfflineRuntime,
	type OfflineOptions,
	offerOffline,
} from "../lib/offline-runtime";
import { READING_OPERATIONS } from "../lib/offline-store";
import { installPwaUpdateCoordinator } from "../lib/pwa-update";
import { initRum } from "../lib/rum-adapter";
import { installStaleBuildReload } from "../lib/stale-build";
import { TelemetryContext } from "../lib/telemetry-context";
import { installThemeSync } from "../lib/theme";
import { createAppRouter } from "../router";
import { getRuntimeConfig } from "../runtime-config";
import { SettingsProvider, type SettingsSlot } from "../settings-slots";
import "../lib/i18n";
import "../index.css";
import { installPwaBuildObservation } from "../lib/client";

export interface MountOptions {
	/** The identity system this build composes. */
	authProvider: AuthProvider;
	/**
	 * Durable tenant downloads the host offers; each browser opts in once.
	 * The host owns fresh session verification.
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
	installAuthInterceptor(authProvider);

	const telemetry = initRum();
	// Plug the live telemetry adapter into the single fatal-error seam.
	setFatalErrorTelemetry(telemetry);

	// The host offers offline mail; this browser opts in once.
	if (offline) offerOffline();
	const offlineChoice = offline && readOfflineChoice();
	const offlineRuntime =
		offline && offlineChoice === "yes"
			? installOfflineRuntime(offline)
			: undefined;

	// Authentication refusals go to the session notice; request owners show other errors inline.
	const queryClient = new QueryClient({
		queryCache: new QueryCache({ onError: escalate }),
		mutationCache: new MutationCache({
			onError: escalate,
			onMutate: async () => {
				const runtime = getOfflineRuntime();
				if (runtime)
					await runtime.authorizeNetwork("write").catch((error: unknown) => {
						throw new NetworkError(error);
					});
			},
		}),
		defaultOptions: {
			mutations: {
				networkMode: offlineRuntime ? "always" : "online",
				retry: false,
			},
			queries: {
				staleTime: 30_000,
				gcTime: offlineRuntime ? Infinity : 5 * 60_000,
				retry: 1,
			},
		},
	});
	if (offlineRuntime)
		for (const _id of READING_OPERATIONS)
			queryClient.setQueryDefaults([{ _id }], { networkMode: "always" });

	if (
		import.meta.env.PROD &&
		typeof __REMIT_PWA_ENABLED__ !== "undefined" &&
		__REMIT_PWA_ENABLED__ &&
		"serviceWorker" in navigator
	) {
		installPwaBuildObservation();
		installPwaUpdateCoordinator(() => queryClient.isMutating() > 0, telemetry);
	} else {
		installStaleBuildReload(() => queryClient.isMutating() > 0);
	}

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

	createRoot(rootElement).render(
		<StrictMode>
			<TelemetryContext.Provider value={telemetry}>
				<QueryClientProvider client={queryClient}>
					<AuthProviderProvider value={authProvider}>
						<SettingsProvider value={{ settingsSlots, peopleDestinationUrl }}>
							<InstallProvider>
								<Provider>
									{offlineRuntime ? (
										<OfflineProvider
											runtime={offlineRuntime}
											client={queryClient}
											gate={Gate}
										>
											{app}
										</OfflineProvider>
									) : offline && !offlineChoice ? (
										<Gate>
											<OfflineChoicePrompt
												onChoose={(choice) =>
													void chooseOffline(choice, { first: true })
												}
											/>
										</Gate>
									) : (
										<Gate>{app}</Gate>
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
