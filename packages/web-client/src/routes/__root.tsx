import { PanelBack } from "@remit/ui";
import { createRootRouteWithContext, Outlet } from "@tanstack/react-router";
import { type ReactNode, Suspense } from "react";
import { useTranslation } from "react-i18next";
import { CalendarChangeNotices } from "../components/calendar/CalendarChangeNotices";
import { ComposeProvider } from "../components/compose/ComposeProvider";
import { AppShellSkeleton } from "../components/layout/AppShellSkeleton";
import { BulkRunProvider } from "../components/mail/BulkRunProvider";
import { CheckAgainProvider } from "../components/mail/CheckAgainProvider";
import { DeleteConfirmProvider } from "../components/mail/DeleteConfirmProvider";
import { OutboxNotices } from "../components/mail/OutboxNotices";
import { RoleAppointmentPromptProvider } from "../components/mail/RoleAppointmentPromptProvider";
import { SelfUpdateOverlay } from "../components/self-update/SelfUpdateOverlay";
import { FatalErrorOverlay } from "../components/ui/FatalErrorOverlay";
import { RootErrorComponent } from "../components/ui/RootError";
import { SelfUpdateProvider } from "../hooks/use-system-update";
import type { RouterContext } from "../router";
import { BackClosesPanel } from "../routing";
import { getRuntimeConfig } from "../runtime-config";

export const Route = createRootRouteWithContext<RouterContext>()({
	component: RootLayout,
	errorComponent: RootErrorComponent,
});

const SkipLink = () => {
	// Provide a string fallback so Suspense doesn't render the raw i18n key
	// while the common namespace is still loading over HTTP.
	const { t } = useTranslation("common", { useSuspense: false });

	return (
		<a
			href="#main-content"
			className="sr-only focus:not-sr-only focus:absolute focus:z-50 focus:p-4 focus:bg-background focus:text-foreground focus:rounded-md"
		>
			{t("accessibility.skipToContent", "Skip to main content")}
		</a>
	);
};

const SelfUpdates = ({ children }: { children: ReactNode }) => {
	if (getRuntimeConfig().updateMode === "managed") return children;
	return (
		<SelfUpdateProvider>
			{children}
			<SelfUpdateOverlay />
		</SelfUpdateProvider>
	);
};

function RootLayout() {
	return (
		<PanelBack value={BackClosesPanel}>
			<RoleAppointmentPromptProvider>
				{/* A bulk run outlives the route that started it, so its owner sits
			    above the router rather than inside the list (#112). */}
				<BulkRunProvider>
					<DeleteConfirmProvider>
						<CheckAgainProvider>
							<SelfUpdates>
								<OutboxNotices />
								<CalendarChangeNotices />
								<ComposeProvider>
									<SkipLink />
									<main
										id="main-content"
										className="min-h-0 flex-1 overflow-hidden"
									>
										<Suspense fallback={<AppShellSkeleton />}>
											<Outlet />
										</Suspense>
									</main>
								</ComposeProvider>
							</SelfUpdates>
						</CheckAgainProvider>
					</DeleteConfirmProvider>
				</BulkRunProvider>
			</RoleAppointmentPromptProvider>
			<FatalErrorOverlay />
		</PanelBack>
	);
}
