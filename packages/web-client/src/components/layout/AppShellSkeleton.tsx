import { Skeleton } from "@remit/ui";

/**
 * AppShellSkeleton — structural placeholder shown on cold load.
 *
 * Renders the inbox chrome (nav rail + list rows) immediately, before the
 * auth session hydrates and the config query resolves, so the user sees the
 * shape of the app instead of a blank screen or a "Loading..." string. The
 * real list components swap in once their own data arrives.
 */

const NavRailSkeleton = () => (
	<div className="hidden h-full w-[17%] min-w-40 max-w-64 shrink-0 flex-col gap-1 border-r border-border p-3 md:flex">
		<Skeleton className="mb-3 h-6 w-24" />
		{Array.from({ length: 6 }).map((_, i) => (
			<div
				// biome-ignore lint/suspicious/noArrayIndexKey: skeleton rows have no stable id
				key={i}
				className="flex items-center gap-2 py-1.5"
			>
				<Skeleton className="size-5 shrink-0" />
				<Skeleton className="h-3.5 flex-1" />
			</div>
		))}
	</div>
);

const ListRowsSkeleton = () => (
	<div className="min-w-0 flex-1">
		{Array.from({ length: 8 }).map((_, i) => (
			<div
				// biome-ignore lint/suspicious/noArrayIndexKey: skeleton rows have no stable id
				key={i}
				className="flex items-start gap-3 border-b border-border py-2 pl-5 pr-4"
			>
				<Skeleton className="mt-0.5 size-7 shrink-0 rounded-full" />
				<div className="flex-1 space-y-1.5">
					<div className="flex justify-between gap-2">
						<Skeleton className="h-3.5 w-28" />
						<Skeleton className="h-3 w-12" />
					</div>
					<Skeleton className="h-3.5 w-48" />
					<Skeleton className="h-3 w-full" />
				</div>
			</div>
		))}
	</div>
);

export const AppShellSkeleton = () => (
	<div className="flex h-full bg-background" aria-hidden="true">
		<NavRailSkeleton />
		<ListRowsSkeleton />
	</div>
);
