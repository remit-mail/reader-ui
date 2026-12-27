/**
 * /calendar — a screen of its own beside /mail, inside the same app frame.
 *
 * The layout owns the first-run guard and nothing else: a reader with no
 * account belongs in onboarding. The view below it draws the toolbar and the
 * grid, and names New event as the page's action.
 */

import { Button, cn, FailureAlert, type PrimaryAction } from "@remit/ui";
import { useQuery } from "@tanstack/react-query";
import { createFileRoute, Outlet, useNavigate } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { AccountMenu } from "../auth/AccountMenu";
import { CalendarNavPane } from "../components/calendar/CalendarNavPane";
import { AppFrame } from "../components/layout/AppFrame";
import {
	AppShellSkeleton,
	ListRowsSkeleton,
} from "../components/layout/AppShellSkeleton";
import { SetPageAction } from "../components/layout/page-action";
import { useOpeningSync } from "../hooks/useStaleAccountSync";
import { configOptions } from "../lib/config-options";
import { mailAccountsOf } from "../lib/sign-in";
import { useIsWritingEvent } from "../routing";
import "../lib/client";

export const Route = createFileRoute("/calendar")({
	loader: ({ context: { queryClient } }) => {
		void queryClient.prefetchQuery(configOptions());
	},
	component: CalendarLayout,
	pendingComponent: AppShellSkeleton,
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
	const mailAccounts = useMemo(
		() => config && mailAccountsOf(config),
		[config],
	);
	useOpeningSync(mailAccounts);

	const hasNoAccounts = Boolean(config && (config.accounts?.length ?? 0) === 0);
	useEffect(() => {
		if (!hasNoAccounts) return;
		navigate({ to: "/onboarding", replace: true });
	}, [hasNoAccounts, navigate]);

	const [action, setAction] = useState<PrimaryAction>();

	return (
		<AppFrame
			action={action}
			hideTabBar={isWriting}
			places={!isLoading && !isError && <CalendarNavPane />}
			topBar={
				<div className="ml-auto flex items-center gap-2">
					{action && (
						<Button onClick={action.onClick}>
							<action.icon />
							{action.label}
						</Button>
					)}
					<AccountMenu />
				</div>
			}
		>
			{isError ? (
				<div className="h-full bg-card p-4 desktop:rounded-tl-xl">
					<FailureAlert
						className="max-w-3xl"
						title="Couldn't load your account"
						error={error}
						onRetry={() => {
							refetch();
						}}
					/>
				</div>
			) : isLoading || hasNoAccounts ? (
				<ListRowsSkeleton />
			) : (
				<SetPageAction value={setAction}>
					<div
						className={cn(
							"h-full overflow-hidden desktop:rounded-tl-xl",
							// The grid ends above the bar that floats over its foot.
							!isWriting && "bg-background pb-[var(--app-tab-bar,0px)]",
						)}
					>
						<Outlet />
					</div>
				</SetPageAction>
			)}
		</AppFrame>
	);
}
