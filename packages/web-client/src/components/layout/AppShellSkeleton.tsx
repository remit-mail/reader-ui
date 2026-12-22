/**
 * AppShellSkeleton — structural placeholder shown on cold load.
 *
 * Renders the inbox chrome (sidebar and list rows) immediately, before the
 * auth session hydrates and the config query resolves, so the user sees the
 * shape of the app instead of a blank screen or a "Loading..." string. The
 * real list components swap in once their own data arrives.
 */

const NavRailSkeleton = () => (
	<div className="hidden h-full w-[248px] shrink-0 animate-pulse flex-col gap-1 p-3 desktop:flex">
		<div className="mb-3 h-6 w-24 rounded-md bg-muted" />
		{Array.from({ length: 6 }).map((_, i) => (
			<div
				// biome-ignore lint/suspicious/noArrayIndexKey: skeleton rows have no stable id
				key={i}
				className="flex items-center gap-2 py-1.5"
			>
				<div className="size-5 shrink-0 rounded-md bg-muted" />
				<div className="h-3.5 flex-1 rounded-md bg-muted" />
			</div>
		))}
	</div>
);

export const ListRowsSkeleton = () => (
	<div className="min-w-0 flex-1 animate-pulse" aria-hidden="true">
		{Array.from({ length: 8 }).map((_, i) => (
			<div
				// biome-ignore lint/suspicious/noArrayIndexKey: skeleton rows have no stable id
				key={i}
				className="flex items-start gap-3 px-5 py-2.5"
			>
				<div className="mt-0.5 size-7 shrink-0 rounded-full bg-muted" />
				<div className="flex-1 space-y-1.5">
					<div className="flex justify-between gap-2">
						<div className="h-3.5 w-28 rounded-md bg-muted" />
						<div className="h-3 w-12 rounded-md bg-muted" />
					</div>
					<div className="h-3.5 w-48 rounded-md bg-muted" />
					<div className="h-3 w-full rounded-md bg-muted" />
				</div>
			</div>
		))}
	</div>
);

export const AppShellSkeleton = () => (
	<div className="wash flex h-full" aria-hidden="true">
		<NavRailSkeleton />
		<ListRowsSkeleton />
	</div>
);
