import type { MouseEvent, ReactNode, SyntheticEvent } from "react";
import { categoryVariant, getCategoryLabel } from "../category-presentation.js";
import {
	Check,
	Paperclip,
	ShieldAlert,
	Star,
	TriangleAlert,
} from "../icons.js";
import { cn } from "../lib/cn.js";
import { ROW_ATTRIBUTE } from "../lib/keymap-dispatch.js";
import { LIST_ROW_ATTRIBUTE } from "../lib/roving-focus.js";
import type { ThreadRowData } from "./app-shell-types.js";
import { provenanceFolderLabel, type ResultFolder } from "./folder-role.js";
import { LabelChip } from "./label-chip.js";
import { MessageSettlementBadge } from "./message-settlement.js";
import { Badge } from "./reui/badge.js";
import { SenderAvatar } from "./sender-avatar.js";
import { SpamRowMarker } from "./spam-row-marker.js";

function FolderChip({ folder }: { folder?: ResultFolder }) {
	const label = folder ? provenanceFolderLabel(folder) : undefined;
	if (!label) return null;
	return (
		<Badge variant="secondary" className="shrink-0">
			{label}
		</Badge>
	);
}

/** Visible keyboard-focus ring for a row reached by the list's arrow-key cursor. */
const ROW_FOCUS_RING =
	"outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset";

/**
 * Returns the CSS classes for a compact row outer element.
 * `active` = open/selected; `focused` = keyboard-focused (left accent rail).
 */
export const compactRowClass = ({
	active,
	focused,
}: {
	active?: boolean;
	focused?: boolean;
}) =>
	cn(
		"relative flex h-8 w-full items-center gap-2 rounded-md px-3 text-left",
		ROW_FOCUS_RING,
		active
			? "bg-card shadow-soft"
			: focused
				? "bg-card/70"
				: "hover:bg-card/70",
		focused &&
			!active &&
			"before:absolute before:inset-y-2 before:left-0 before:w-0.5 before:rounded-full before:bg-link",
	);

/**
 * Returns the CSS classes for a comfortable row outer element.
 * `active` = open/selected; `focused` = keyboard-focused (left accent rail).
 */
export const comfortableRowClass = ({
	active,
	focused,
}: {
	active?: boolean;
	focused?: boolean;
}) =>
	cn(
		// the left padding is the unread dot's gutter
		"relative flex w-full items-start gap-3 rounded-md py-2.5 pr-3 pl-5 text-left transition-colors",
		ROW_FOCUS_RING,
		active
			? "bg-card shadow-soft"
			: focused
				? "bg-card/70"
				: "hover:bg-card/70",
		focused &&
			!active &&
			"before:absolute before:inset-y-2 before:left-0 before:w-0.5 before:rounded-full before:bg-link",
	);

/**
 * Inner body of a compact (mutt-mode) row. Place inside any wrapper element.
 * The wrapper should use `compactRowClass()` for the outer CSS.
 */
export function CompactRowBody({ thread }: { thread: ThreadRowData }) {
	const unread = !thread.isRead;
	return (
		<>
			<span className="flex w-4 shrink-0 items-center justify-center">
				{thread.spam ? (
					thread.spam.label.name === "Phishing" ? (
						<ShieldAlert
							className="size-3.5 text-destructive"
							role="img"
							aria-label="Phishing"
						/>
					) : (
						<TriangleAlert
							className="size-3.5 text-warning"
							role="img"
							aria-label="Spam"
						/>
					)
				) : thread.starred ? (
					<Star className="size-3 fill-warning text-warning" />
				) : unread ? (
					<span className="size-1.5 rounded-full bg-primary" />
				) : null}
			</span>
			<span
				className={cn(
					"w-36 shrink-0 truncate text-xs",
					unread ? "font-semibold text-foreground" : "text-muted-foreground",
				)}
			>
				{thread.fromName}
			</span>
			<span className="min-w-0 flex-1 truncate text-xs">
				<span
					className={cn(
						unread ? "font-medium text-foreground" : "text-muted-foreground",
					)}
				>
					{thread.subject}
				</span>
				<span className="text-muted-foreground"> — {thread.snippet}</span>
			</span>
			{thread.hasAttachment && (
				<Paperclip
					className="size-3 shrink-0 text-faint"
					role="img"
					aria-label="Has an attachment"
				/>
			)}
			<FolderChip folder={thread.folder} />
			{thread.settlement && (
				<MessageSettlementBadge settlement={thread.settlement} />
			)}
			<span className="w-11 shrink-0 text-right text-xs text-muted-foreground tabular-nums">
				{thread.timeLabel}
			</span>
		</>
	);
}

/**
 * Bold the literal (case-insensitive) occurrences of `query` in `text`. Used by
 * the search rows so a match is visible in the subject and snippet it was found
 * in; an absent or blank query leaves the text alone.
 */
function highlightMatches(text: string, query?: string): ReactNode {
	const term = query?.trim();
	if (!term) return text;
	const lower = text.toLowerCase();
	const needle = term.toLowerCase();
	const parts: ReactNode[] = [];
	let cursor = 0;
	let match = lower.indexOf(needle, cursor);
	let key = 0;
	while (match !== -1) {
		if (match > cursor) parts.push(text.slice(cursor, match));
		parts.push(
			<mark
				key={key++}
				className="bg-transparent font-semibold text-foreground"
			>
				{text.slice(match, match + needle.length)}
			</mark>,
		);
		cursor = match + needle.length;
		match = lower.indexOf(needle, cursor);
	}
	if (cursor < text.length) parts.push(text.slice(cursor));
	return parts;
}

/** What a comfortable row shows of a thread. */
export type RowContent = Omit<ThreadRowData, "fromEmail">;

/**
 * Text/glyph content block of a comfortable row (everything after the leading
 * avatar/slot). Consumers provide their own leading element (Avatar, checkbox,
 * etc.) and the unread dot (via the absolute-positioned sibling). Use this with
 * `comfortableRowClass()` and render the leading slot + unread dot separately.
 */
export function ComfortableRowTextContent({
	thread,
	badge,
	highlightQuery,
}: {
	thread: RowContent;
	/** Extra chip rendered after the category badge (e.g. an auto-moved indicator). */
	badge?: ReactNode;
	/** Bold this term where it occurs literally in the subject and snippet. */
	highlightQuery?: string;
}) {
	const unread = !thread.isRead;
	return (
		<span className="@container min-w-0 flex-1">
			<span className="flex items-baseline justify-between gap-2">
				<span
					className={cn(
						"flex min-w-0 items-center gap-1.5 truncate text-dense",
						unread
							? "font-semibold text-foreground"
							: "font-medium text-muted-foreground",
					)}
				>
					{thread.trust === "vip" && (
						<span className="size-1.5 shrink-0 rounded-full bg-link" />
					)}
					<span className="truncate">{thread.fromName}</span>
					{thread.messageCount != null && thread.messageCount > 1 && (
						<span className="shrink-0 text-xs font-normal text-faint">
							{thread.messageCount}
						</span>
					)}
				</span>
				<span className="shrink-0 text-xs text-muted-foreground tabular-nums">
					{thread.timeLabel}
				</span>
			</span>
			<span className="flex items-center gap-1.5">
				<span
					className={cn(
						"truncate text-dense",
						unread ? "text-foreground" : "text-muted-foreground",
					)}
				>
					{highlightMatches(thread.subject, highlightQuery)}
				</span>
				{thread.starred && (
					<Star className="size-3 shrink-0 fill-warning text-warning" />
				)}
				{thread.hasAttachment && (
					<Paperclip
						className="size-3 shrink-0 text-faint"
						role="img"
						aria-label="Has an attachment"
					/>
				)}
			</span>
			<span className="flex items-center gap-1.5">
				<span className="line-clamp-1 min-w-0 flex-1 text-xs text-muted-foreground">
					{highlightMatches(thread.snippet, highlightQuery)}
				</span>
				<FolderChip folder={thread.folder} />
				{thread.category && thread.category !== "personal" && (
					<Badge
						variant={categoryVariant[thread.category]}
						// A narrow row has room for the spam mark or the category, not both.
						className={cn(thread.spam && "hidden @3xs:inline-flex")}
					>
						{getCategoryLabel(thread.category)}
					</Badge>
				)}
				{thread.spam && (
					<SpamRowMarker
						label={thread.spam.label}
						suspected={thread.spam.suspected}
					/>
				)}
				{thread.labels
					?.filter((label) => label.labelId !== thread.spam?.label.labelId)
					.map((label) => (
						<LabelChip key={label.labelId} label={label} className="max-w-20" />
					))}
				{thread.settlement && (
					<MessageSettlementBadge settlement={thread.settlement} />
				)}
				{badge}
			</span>
		</span>
	);
}

/**
 * Checkbox state for a selectable row. Absent on a row that cannot be
 * multi-selected (a read-only list), which
 * renders the avatar alone.
 */
/** What the toggle handler needs off the click or keypress that triggered it. */
export type RowToggleEvent = Pick<
	SyntheticEvent,
	"preventDefault" | "stopPropagation"
>;

export interface RowSelection {
	checked: boolean;
	/** Keep the checkbox visible instead of revealing it on hover. */
	alwaysVisible?: boolean;
	onToggle: (event: RowToggleEvent) => void;
}

/**
 * Leading slot of a comfortable row: the avatar, with a checkbox layered over
 * it when the row is selectable. A pointer that hovers sees the checkbox; a
 * finger taps the avatar. Fixed at the avatar's 32px so the row never reflows as
 * the checkbox appears.
 */
export function ComfortableRowLeading({
	thread,
	icon,
	selection,
}: {
	thread: RowContent;
	/** Stands in for the avatar. */
	icon?: ReactNode;
	selection?: RowSelection;
}) {
	if (!selection) {
		return icon ?? <SenderAvatar name={thread.fromName} />;
	}
	const { checked, alwaysVisible } = selection;
	const leading = cn(
		"absolute inset-0 transition-opacity group-hover:opacity-0",
		(checked || alwaysVisible) && "opacity-0",
	);
	return (
		<span className="relative size-8 shrink-0">
			{icon ? (
				<span className={leading}>{icon}</span>
			) : (
				<SenderAvatar name={thread.fromName} className={leading} />
			)}
			{/* A span, not a <button>: the row itself is a button (the
			    cross-account lists) or a link (the mailbox list), and neither may nest an
			    interactive element. The button role and label are what the user and
			    the test suite address, so both stay. */}
			{/* biome-ignore lint/a11y/useSemanticElements: a nested <button> inside the row's own button/link is invalid HTML */}
			<span
				role="button"
				// Out of the tab order: the row is the list's single tab stop, and this
				// control is `opacity-0` until hover, so a tabbable one would put focus
				// on something invisible on every row.
				tabIndex={-1}
				onClick={selection.onToggle}
				onKeyDown={(event) => {
					if (event.key !== "Enter" && event.key !== " ") return;
					event.preventDefault();
					event.stopPropagation();
					selection.onToggle(event);
				}}
				className={cn(
					// The hit area is 44px, for a finger.
					"absolute inset-0 flex size-8 items-center justify-center rounded-full border transition-opacity before:absolute before:-inset-1.5 desktop:before:hidden",
					checked
						? "bg-primary border-primary text-primary-foreground opacity-100"
						: alwaysVisible
							? "border-faint/40 bg-background opacity-100"
							: "border-faint/40 bg-background opacity-0 group-hover:opacity-100",
				)}
				aria-label={checked ? "Deselect message" : "Select message"}
			>
				{checked && <Check className="size-3" />}
			</span>
		</span>
	);
}

/**
 * Full inner body of a comfortable row (unread dot + leading slot + text
 * content). Place inside any wrapper element that uses `comfortableRowClass()`.
 */
export function ComfortableRowBody({
	thread,
	icon,
	selection,
	badge,
	highlightQuery,
}: {
	thread: RowContent;
	/** Stands in for the avatar. */
	icon?: ReactNode;
	selection?: RowSelection;
	badge?: ReactNode;
	/** Bold this term where it occurs literally in the subject and snippet. */
	highlightQuery?: string;
}) {
	const unread = !thread.isRead;
	return (
		<>
			{unread && (
				<span className="absolute left-1.5 top-1/2 size-1.5 -translate-y-1/2 rounded-full bg-primary" />
			)}
			<ComfortableRowLeading
				thread={thread}
				icon={icon}
				selection={selection}
			/>
			<ComfortableRowTextContent
				thread={thread}
				badge={badge}
				highlightQuery={highlightQuery}
			/>
		</>
	);
}

/**
 * What marks a row as a row: the roving-focus marker, the message-list marker
 * the keyboard layer reads to leave Enter and Space with the list rather than
 * with the button under focus, and the id the cursor finds it by. The app's own
 * row carries the same three (`MessageRow`), so a key pressed on a kit row does
 * what it does on an app row.
 */
const rowMarkers = (thread: ThreadRowData) => ({
	...LIST_ROW_ATTRIBUTE,
	[ROW_ATTRIBUTE]: "",
	"data-message-id": thread.id,
});

export function CompactRow({
	thread,
	active,
	focused,
	tabIndex,
	onClick,
}: {
	thread: ThreadRowData;
	active?: boolean;
	focused?: boolean;
	tabIndex?: number;
	onClick?: (event: MouseEvent<HTMLButtonElement>) => void;
}) {
	return (
		<button
			type="button"
			{...rowMarkers(thread)}
			tabIndex={tabIndex}
			onClick={onClick}
			className={compactRowClass({ active, focused })}
		>
			<CompactRowBody thread={thread} />
		</button>
	);
}

export function ComfortableRow({
	thread,
	active,
	focused,
	tabIndex,
	selection,
	onClick,
}: {
	thread: ThreadRowData;
	active?: boolean;
	focused?: boolean;
	tabIndex?: number;
	selection?: RowSelection;
	onClick?: (event: MouseEvent<HTMLButtonElement>) => void;
}) {
	return (
		<button
			type="button"
			{...rowMarkers(thread)}
			tabIndex={tabIndex}
			onClick={onClick}
			className={cn("group", comfortableRowClass({ active, focused }))}
		>
			<ComfortableRowBody thread={thread} selection={selection} />
		</button>
	);
}
