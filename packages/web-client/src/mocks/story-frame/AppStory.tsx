import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { createMemoryHistory, RouterProvider } from "@tanstack/react-router";
import { Fragment, useState } from "react";
import {
	type AuthProvider,
	AuthProviderProvider,
	noneAuthProvider,
} from "../../auth/provider";
import { AppPage } from "../../components/ui/ErrorBannerProvider";
import { writeSeenChanges } from "../../lib/calendar-change-notice";
import { openedDrafts, updateOpenDraft } from "../../lib/open-draft";
import { writeSeenUntil } from "../../lib/outbox-notice";
import { noopTelemetry } from "../../lib/telemetry";
import { clearTypedCalendar } from "../../lib/typed-calendar";
import { createAppRouter } from "../../router";
import { SettingsProvider, type SettingsSlot } from "../../settings-slots";
import "../../lib/i18n";
import "../../lib/client";

import { InstallProvider } from "../../components/install/InstallProvider";
import {
	draftsWithKeptText,
	dropWaitingText,
	freeKeptTexts,
	waitingTexts,
} from "../../hooks/useSaveDraft";

export interface AppStoryProps {
	url: string;
	pwaEnabled?: boolean;
	authProvider?: AuthProvider;
	settingsSlots?: SettingsSlot[];
	/** Host People administration URL, replacing the self-host People panel. */
	peopleDestinationUrl?: string;
}

const createStoryQueryClient = (): QueryClient =>
	new QueryClient({
		defaultOptions: {
			queries: { staleTime: Number.POSITIVE_INFINITY, retry: false },
			mutations: { networkMode: "always" },
		},
	});

/**
 * Stories share a page. Text of the one before would be a draft in this one, and a
 * notice that was closed there wouldn't show here.
 */
const forgetTheOneBefore = (): void => {
	writeSeenUntil("notSent", 0);
	writeSeenUntil("mayHaveBeenSent", 0);
	writeSeenChanges([]);
	for (const draft of openedDrafts(({ shownIn }) => shownIn === 0)) {
		draft.cancelScheduled?.();
		draft.cancelScheduled = undefined;
		updateOpenDraft(draft, { isClosed: true });
	}
	for (const id of draftsWithKeptText()) freeKeptTexts(id);
	for (const { key } of waitingTexts()) dropWaitingText(key);
	clearTypedCalendar();
};

export function AppStory({
	url,
	authProvider = noneAuthProvider,
	settingsSlots = [],
	peopleDestinationUrl,
	pwaEnabled = false,
}: AppStoryProps) {
	const [queryClient] = useState(createStoryQueryClient);
	const [router] = useState(() => {
		forgetTheOneBefore();
		authProvider.configure();
		return createAppRouter(
			queryClient,
			noopTelemetry,
			createMemoryHistory({ initialEntries: [url] }),
		);
	});
	const Provider = authProvider.Provider ?? Fragment;
	const SessionGate = authProvider.SessionGate ?? Fragment;

	return (
		<QueryClientProvider client={queryClient}>
			<AuthProviderProvider value={authProvider}>
				<SettingsProvider value={{ settingsSlots, peopleDestinationUrl }}>
					<InstallProvider enabled={pwaEnabled}>
						<Provider>
							<SessionGate>
								<AppPage>
									<RouterProvider router={router} />
								</AppPage>
							</SessionGate>
						</Provider>
					</InstallProvider>
				</SettingsProvider>
			</AuthProviderProvider>
		</QueryClientProvider>
	);
}
