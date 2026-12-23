import { type ReactNode, useEffect, useRef } from "react";
import { ArrowLeft, Clock } from "../icons.js";
import { DrawerRow } from "./drawer-row.js";
import { SearchBar, type SearchBarProps } from "./search-bar.js";
import { SearchResults, type SearchResultsProps } from "./search-results.js";
import { Button } from "./ui/button.js";

export interface PhoneSearchProps
	extends SearchResultsProps,
		Pick<SearchBarProps, "chips" | "onRemoveChip" | "suggest"> {
	onChange: (value: string) => void;
	/** Back to the list the search was opened from. */
	onBack: () => void;
	/** The phone's bar, with Search as the current place. */
	children: ReactNode;
}

/**
 * Search on a phone. The field has the focus, so the keyboard comes up at once.
 * Under it are the last searches, and as soon as something is typed, the emails.
 * Enter puts the keyboard away.
 */
export function PhoneSearch({
	onChange,
	onBack,
	chips,
	onRemoveChip,
	suggest,
	children,
	...results
}: PhoneSearchProps) {
	const { value, recentSearches = [], onPickRecent } = results;
	const header = useRef<HTMLElement>(null);
	useEffect(() => header.current?.querySelector("input")?.focus(), []);
	return (
		<article className="relative flex h-full flex-col bg-background">
			<header
				ref={header}
				className="flex shrink-0 items-center gap-1 py-1.5 pr-3 pl-1"
			>
				<Button
					variant="ghost"
					size="icon"
					aria-label="Back to the list"
					onClick={onBack}
					className="size-11 shrink-0 [&_svg]:size-5"
				>
					<ArrowLeft />
				</Button>
				<SearchBar
					value={value}
					onChange={onChange}
					onClear={() => onChange("")}
					chips={chips}
					onRemoveChip={onRemoveChip}
					suggest={suggest}
					placeholder="Search all mail"
					globalFocusKey={false}
					size="lg"
					submitOnEnter
					className="min-h-11 bg-muted"
				/>
			</header>
			<div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-1 pb-28">
				{value.trim() === "" && recentSearches.length > 0 ? (
					<ul aria-label="Recent searches">
						{recentSearches.map((recent) => (
							<li key={recent}>
								<DrawerRow
									icon={<Clock />}
									label={recent}
									onClick={() => onPickRecent?.(recent)}
								/>
							</li>
						))}
					</ul>
				) : (
					<SearchResults {...results} plain />
				)}
			</div>
			{children}
		</article>
	);
}
