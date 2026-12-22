/**
 * /calendar — a screen of its own beside /mail, inside the same app frame.
 *
 * The layout owns the first-run guard and nothing else: a reader with no
 * account belongs in onboarding. The view below it draws the toolbar, the side
 * pane and the grid.
 */

import { ErrorState } from "@remit/ui";
import { useQuery } from "@tanstack/react-query";
import { createFileRoute, Outlet, useNavigate } from "@tanstack/react-router";
import { useEffect } from "react";
import { AppFrame } from "../components/layout/AppFrame";
import { AppShellSkeleton } from "../components/layout/AppShellSkeleton";
import { CalendarTopBar } from "../components/layout/CalendarTopBar";
import { DesktopChrome } from "../components/layout/DesktopChrome";
import { useOpeningSync } from "../hooks/useStaleAccountSync";
import { configOptions } from "../lib/config-options";
import { useIsWritingEvent } from "../routing";
import "../lib/client";

export const Route = createFileRoute("/calendar")({
	loader: ({ context: { queryClient } }) => {
		void queryClient.prefetchQuery(configOptions());
	},
	component: CalendarLayout,
});

function CalendarLayout() {
	const navigate = useNavigate();
	const isWriting = useIsWritingEvent();
	const {
		data: config,
		isLoading,
		isError,
		error,
		refetch,
	} = useQuery(configOptions());
	useOpeningSync(config?.accounts);

	const hasNoAccounts = Boolean(config && (config.accounts?.length ?? 0) === 0);
	useEffect(() => {
		if (!hasNoAccounts) return;
		navigate({ to: "/onboarding", replace: true });
	}, [hasNoAccounts, navigate]);

	if (isError) {
		return (
			<DesktopChrome topBar={<CalendarTopBar />}>
				<div className="flex h-full items-center justify-center bg-background p-4">
					<ErrorState
						title="Couldn't load your account"
						error={error}
						onRetry={() => {
							refetch();
						}}
					/>
				</div>
			</DesktopChrome>
		);
	}

	return (
		<AppFrame hideTabBar={isWriting}>
			<DesktopChrome topBar={<CalendarTopBar />}>
				{isLoading || hasNoAccounts ? <AppShellSkeleton /> : <Outlet />}
			</DesktopChrome>
		</AppFrame>
	);
}
