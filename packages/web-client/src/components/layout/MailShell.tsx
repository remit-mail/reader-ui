import { cn, ThreeColumn } from "@remit/ui";
import { createContext, type ReactNode, useContext, useRef } from "react";
import { type ListPlace, ListPlaceContext } from "../../hooks/useListPlace";
import { useIsComposing, useOpensDetail } from "../../routing";
import { FullCompose } from "../compose/FullCompose";
import { ListRowsSkeleton } from "./AppShellSkeleton";

/**
 * What the `/mail` layout hands the list route that mounts the panes.
 *
 * It lives outside the route files for the same reason
 * `lib/mail-context.ts` does: the generated route tree imports route files
 * relatively, so a context declared inside one of them can resolve to a second
 * module instance and hand the consumer an empty default.
 */
export interface MailShellChrome {
	/** Phones and upright tablets show one pane, so a list mounts its phone view. */
	isSinglePane: boolean;
	isLoading: boolean;
}

const MailShellCtx = createContext<MailShellChrome | null>(null);

export const MailShellProvider = ({
	chrome,
	children,
}: {
	chrome: MailShellChrome;
	children: ReactNode;
}) => <MailShellCtx.Provider value={chrome}>{children}</MailShellCtx.Provider>;

export interface MailShellProps {
	/** The single pane, list and open thread both. */
	phone: ReactNode;
	list: ReactNode;
	reading: ReactNode;
	/** The intelligence panel, which covers the page at every width. */
	intelligence?: ReactNode;
}

/**
 * The panes a list route mounts: the list beside the open message on desktop,
 * and one pane that swaps between them everywhere else.
 *
 * Compose is the one surface the single pane cannot take from the `Outlet`,
 * because at this width there is no reading pane to fill. It is read off the
 * address here rather than in each list's phone view, so the lists cannot
 * disagree about it.
 */
export function MailShell({
	phone,
	list,
	reading,
	intelligence,
}: MailShellProps) {
	const chrome = useContext(MailShellCtx);
	const isComposing = useIsComposing();
	const opensDetail = useOpensDetail();
	const listPlace = useRef<ListPlace>(undefined);
	if (!chrome) return <ListRowsSkeleton />;

	if (chrome.isSinglePane)
		return (
			<div
				className={cn(
					"safe-area-frame h-full overflow-hidden",
					// A list runs on under the bar, to the edge of the screen.
					opensDetail ? "bg-card" : "bg-background pb-0",
				)}
			>
				{chrome.isLoading ? (
					<ListRowsSkeleton />
				) : (
					<>
						<ListPlaceContext value={listPlace}>
							{isComposing ? <FullCompose /> : phone}
						</ListPlaceContext>
						{intelligence}
					</>
				)}
			</div>
		);

	return (
		<>
			<ThreeColumn
				listTitle="Messages"
				name="mail-list"
				defaultListWidth={384}
				minListWidth={280}
				list={chrome.isLoading ? <ListRowsSkeleton /> : list}
				item={chrome.isLoading ? null : reading}
				empty={null}
			/>
			{!chrome.isLoading && intelligence}
		</>
	);
}
