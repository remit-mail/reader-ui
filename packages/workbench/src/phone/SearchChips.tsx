import {
	Button,
	cn,
	MobileSearchView,
	SearchBar,
	SearchResults,
} from "@remit/ui";
import { X } from "@remit/ui/icons";
import { useState } from "react";
import { MainBar } from "./MainBar";
import { nothing, PhoneScreen } from "./PhoneScreen";

const FILTERS = ["from:garden", "is:unread", "has:attachment"];

const RESULTS = [
	{
		id: "swap",
		subject: "Seed swap on Saturday",
		snippet: "Bring what you have left. The list of seeds is attached.",
		date: "13:05",
	},
	{
		id: "rota",
		subject: "Who waters on Saturday?",
		snippet: "The new rota is attached. Swap with a neighbour if you must.",
		date: "Sun",
	},
	{
		id: "compost",
		subject: "Compost comes on Saturday",
		snippet: "The map shows where the heap goes this time.",
		date: "28 May",
	},
].map((mail) => ({ ...mail, sender: "Garden club", unread: true }));

/** A search on a phone, with chips as they are today or chips that fit a thumb. */
export function SearchChips({ size }: { size: "today" | "thumb" }) {
	const [filters, setFilters] = useState(FILTERS);
	const value = [...filters, "saturday"].join(" ");
	const tokens = filters.map((label) => ({
		label,
		onRemove: () => setFilters(filters.filter((filter) => filter !== label)),
	}));
	const results = {
		value,
		sections: [{ id: "top", label: "Top matches", results: RESULTS }],
		scope: { kind: "collection" } as const,
	};
	return (
		<PhoneScreen bar={<MainBar />}>
			{size === "today" ? (
				<MobileSearchView
					{...results}
					tokens={tokens}
					onChange={nothing}
					onClear={nothing}
					onCancel={nothing}
				/>
			) : (
				<>
					<div className="flex h-10 shrink-0 items-center gap-2 border-b border-border bg-card px-3">
						<SearchBar
							value={value}
							onChange={nothing}
							onClear={nothing}
							globalFocusKey={false}
							showClearButton={false}
							className="min-w-0 flex-1"
						/>
						<Button
							variant="ghost"
							size="icon-sm"
							aria-label="Clear and close search"
							className="-mr-1 shrink-0"
						>
							<X />
						</Button>
					</div>
					<div className="flex-1 overflow-y-auto pb-[var(--app-tab-bar,0px)]">
						{tokens.length > 0 && (
							<div className="flex flex-wrap gap-2 border-b border-border bg-card px-3 py-2">
								{tokens.map((token) => (
									<ThumbChip key={token.label} {...token} />
								))}
							</div>
						)}
						<SearchResults {...results} />
					</div>
				</>
			)}
		</PhoneScreen>
	);
}

/** The whole chip takes the filter off: 36px to see and, with a gap of 8px, 44px to hit. */
function ThumbChip({
	label,
	onRemove,
}: {
	label: string;
	onRemove: () => void;
}) {
	return (
		<button
			type="button"
			aria-label={`Remove filter: ${label}`}
			onClick={onRemove}
			className={cn(
				"relative inline-flex h-9 max-w-full items-center gap-2 rounded-full border border-border bg-muted px-3 text-sm text-muted-foreground outline-none after:absolute after:-inset-1 focus-visible:ring-2 focus-visible:ring-ring active:bg-accent",
			)}
		>
			<span className="truncate">{label}</span>
			<X className="size-4 shrink-0" aria-hidden="true" />
		</button>
	);
}
