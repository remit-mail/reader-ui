import { type ReactElement, type ReactNode, useEffect, useRef } from "react";
import { BookPlus, EyeOff } from "../icons.js";
import { cn } from "../lib/cn.js";
import { DESKTOP_MEDIA_QUERY } from "../lib/layout-breakpoints.js";
import { useOverlayScope } from "../lib/overlay-scope.js";
import { useRovingFocus } from "../lib/roving-focus.js";
import { useMatchMedia } from "../lib/use-match-media.js";
import { SidePanel } from "./side-panel.js";
import { Button } from "./ui/button.js";
import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuItem,
} from "./ui/dropdown-menu.js";
import { Skeleton } from "./ui/skeleton.js";

const SKELETON_WIDTHS = ["w-28", "w-20", "w-24"];

/** Viewport-relative bounding box of the misspelt word. */
export interface CorrectionMenuAnchor {
	readonly left: number;
	readonly right: number;
	readonly top: number;
	readonly bottom: number;
}

interface RowProps {
	onClick: () => void;
	lang?: string;
	className?: string;
	"data-testid"?: string;
	children: ReactNode;
}

export interface RichTextCorrectionMenuProps {
	word: string;
	/** Null while the checker is still answering. */
	suggestions: readonly string[] | null;
	/** What the checker said when it could not answer. */
	failure: string | null;
	anchor: CorrectionMenuAnchor;
	language: string;
	onReplace: (suggestion: string) => void;
	onIgnore: () => void;
	/** Rendered only when the mount carries somewhere to put the word. */
	onAddWord?: () => void;
	/**
	 * `returnFocus` is false when the writer's own click is already on its way
	 * somewhere else, and taking the caret back would fight it.
	 */
	onDismiss: (returnFocus: boolean) => void;
}

const CorrectionRows = ({
	word,
	suggestions,
	failure,
	language,
	onReplace,
	onIgnore,
	onAddWord,
	Row,
}: Omit<RichTextCorrectionMenuProps, "anchor" | "onDismiss"> & {
	Row: (props: RowProps) => ReactElement;
}) => (
	<>
		<p
			lang={language}
			data-testid="spell-word"
			className="px-1.5 pb-1 pt-1.5 text-xs font-medium text-faint"
		>
			{word}
		</p>
		{suggestions === null && failure === null
			? SKELETON_WIDTHS.map((width) => (
					<div
						key={width}
						aria-hidden="true"
						data-testid="spell-suggestion-skeleton"
						className="flex min-h-8 items-center px-1.5"
					>
						<Skeleton className={cn("h-3", width)} />
					</div>
				))
			: null}
		{failure !== null && (
			<p
				role="alert"
				data-testid="spell-suggestions-failed"
				className="px-1.5 py-2 text-dense text-destructive"
			>
				No suggestions came back: {failure}
			</p>
		)}
		{suggestions?.length === 0 && (
			<p
				data-testid="spell-no-suggestions"
				className="px-1.5 py-2 text-dense text-muted-foreground"
			>
				No suggestions for this word.
			</p>
		)}
		{suggestions?.map((suggestion) => (
			<Row
				key={suggestion}
				lang={language}
				data-testid="spell-suggestion"
				className="font-medium"
				onClick={() => onReplace(suggestion)}
			>
				{suggestion}
			</Row>
		))}
		<hr className="my-1 border-border" />
		<Row data-testid="spell-ignore" onClick={onIgnore}>
			<EyeOff />
			Ignore for now
		</Row>
		{onAddWord && (
			<Row data-testid="spell-add-word" onClick={onAddWord}>
				<BookPlus />
				Add to dictionary
			</Row>
		)}
	</>
);

const MenuRow = (props: RowProps) => <DropdownMenuItem {...props} />;

const SheetRow = ({ className, ...props }: RowProps) => (
	<Button
		variant="ghost"
		role="menuitem"
		className={`h-11 w-full justify-start px-1.5 ${className ?? ""}`}
		{...props}
	/>
);

/** The phone's rows: the arrow keys walk them as they do in the menu. */
const SheetMenu = (
	rows: Omit<RichTextCorrectionMenuProps, "anchor" | "onDismiss">,
) => {
	const ref = useRef<HTMLDivElement>(null);
	useRovingFocus({ containerRef: ref, itemSelector: '[role="menuitem"]' });
	useEffect(() => {
		ref.current?.focus();
	}, []);
	return (
		<div
			ref={ref}
			role="menu"
			aria-label={`Corrections for ${rows.word}`}
			tabIndex={-1}
			data-testid="spell-menu"
			className="flex flex-col outline-none"
		>
			<CorrectionRows {...rows} Row={SheetRow} />
		</div>
	);
};

/**
 * The corrections offered for one misspelt word. The menu is up before the
 * checker has answered — skeleton rows stand where the suggestions will be —
 * and it never goes quiet: a request that failed says so where the suggestions
 * would have been, and ignoring the word stays reachable either way.
 *
 * Below the desktop gate the same rows are a sheet, because a popover anchored
 * to a word sits under the thumb that opened it.
 */
export const RichTextCorrectionMenu = ({
	anchor,
	onDismiss,
	...rows
}: RichTextCorrectionMenuProps) => {
	const desktop = useMatchMedia(DESKTOP_MEDIA_QUERY);
	useOverlayScope({
		id: "correction-menu",
		open: desktop,
		answers: { back: () => onDismiss(true) },
	});

	if (!desktop)
		return (
			<SidePanel
				open
				onClose={() => onDismiss(true)}
				title={`Corrections for ${rows.word}`}
				phone="sheet"
			>
				<SheetMenu {...rows} />
			</SidePanel>
		);

	return (
		<DropdownMenu
			open
			modal={false}
			onOpenChange={(_, { reason }) => {
				if (reason === "item-press") return;
				onDismiss(reason !== "outside-press");
			}}
		>
			<DropdownMenuContent
				anchor={{
					getBoundingClientRect: () => ({
						...anchor,
						x: anchor.left,
						y: anchor.top,
						width: anchor.right - anchor.left,
						height: anchor.bottom - anchor.top,
					}),
				}}
				finalFocus={false}
				aria-label={`Corrections for ${rows.word}`}
				data-testid="spell-menu"
				className="w-auto max-w-64 min-w-44 [&_[role=menuitem]]:min-h-8"
			>
				<CorrectionRows {...rows} Row={MenuRow} />
			</DropdownMenuContent>
		</DropdownMenu>
	);
};
