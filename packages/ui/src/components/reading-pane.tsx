import { type ReactNode, useState } from "react";
import { ChevronDown, ChevronRight } from "../icons.js";
import { cn } from "../lib/cn.js";
import { isSelfRowActivation } from "../lib/row-keyboard.js";
import type { ThreadMessageData } from "./app-shell-types.js";
import { MessageBodyRegion } from "./message-body-view.js";
import { SenderAvatar } from "./sender-avatar.js";
import { Button } from "./ui/button.js";

/**
 * One collapsed thread row. Presentational and prop-driven: the kit owns the
 * row rhythm (shared `px-2`/`desktop:px-4` gutter, leading chevron, `md` avatar,
 * fixed-width sender, snippet) and the app injects its interactivity via slots
 * — `onClick` to expand, `isFocused`/`isUnread` for the keyboard ring and
 * unread dot, and a `trailing` slot for the star/attachment/date cluster.
 *
 * The row is a `role="button"` div rather than a native `<button>` so the
 * `trailing` slot can hold its own interactive controls (the star toggle) —
 * `<button>` inside `<button>` is invalid HTML and throws a hydration error
 * (#1232). Keyboard operation (Enter/Space) is wired by hand to keep the whole
 * row expandable, guarded so a keypress bubbling up from the star doesn't also
 * expand the row (`isSelfRowActivation`); the star stops click propagation so it
 * toggles on its own.
 */
export function CollapsedMessage({
	message,
	onClick,
	isFocused,
	isUnread,
	trailing,
}: {
	message: ThreadMessageData;
	/** Expand handler. */
	onClick: () => void;
	/** Keyboard-focus indicator (inset ring), independent of hover. */
	isFocused?: boolean;
	/** Bolds the sender and overlays the unread dot on the avatar. */
	isUnread?: boolean;
	/** Trailing cluster (star button, attachment icon, date). */
	trailing?: ReactNode;
}) {
	const content = (
		<>
			<ChevronRight className="size-3.5 shrink-0 text-faint" />
			<div className="relative shrink-0">
				<SenderAvatar name={message.fromName} />
				{isUnread && (
					<span className="absolute -top-0.5 -right-0.5 size-2 rounded-full border border-background bg-primary" />
				)}
			</div>
			<span
				className={cn(
					"w-36 truncate text-dense max-md:flex-1",
					isUnread
						? "font-semibold text-foreground"
						: "font-medium text-muted-foreground",
				)}
			>
				{message.fromName}
			</span>
			<span className="min-w-0 flex-1 truncate text-xs text-faint max-md:hidden">
				{message.snippet}
			</span>
			{trailing}
		</>
	);

	const className = cn(
		"group flex h-12 w-full items-center gap-3 border-b border-border px-2 text-left transition-colors hover:bg-muted desktop:px-4",
		isFocused && "bg-muted ring-1 ring-inset ring-primary/30",
	);

	return (
		// biome-ignore lint/a11y/useSemanticElements: a nested <button> (the star in the trailing slot) inside a native <button> is invalid HTML and throws a hydration error (#1232); a role="button" div keeps the whole row keyboard-expandable while letting the star be its own control
		<div
			role="button"
			tabIndex={0}
			aria-expanded={false}
			onClick={onClick}
			onKeyDown={(e) => {
				if (!isSelfRowActivation(e)) return;
				e.preventDefault();
				onClick();
			}}
			className={cn(className, "cursor-pointer")}
		>
			{content}
		</div>
	);
}

/**
 * One expanded thread message. Presentational and prop-driven: the kit owns the
 * header rhythm (leading chevron, `md` avatar, sender block) and the body
 * spacing; the app injects its interactivity and real data via slots —
 * `onHeaderClick` to collapse, `isFocused`/`isUnread`, a `senderBadge` after the
 * name, `trailing` for the date, `to` for the recipient line, `indicators` for
 * the star/attachment row, `actionMenu` for the kebab, and `body` for the real
 * message body (loading/error/raw).
 */
export function ExpandedMessage({
	message,
	onHeaderClick,
	isFocused,
	senderBadge,
	trailing,
	to,
	foldsTo,
	indicators,
	actionMenu,
	body,
}: {
	message: ThreadMessageData;
	/** Collapse handler on the sender block. Without it the message can't collapse. */
	onHeaderClick?: () => void;
	/**
	 * Keyboard cursor. Rings the sender row, the way it rings a collapsed row —
	 * never the message, which would draw an accent line down both sides of the
	 * email and read as a card edge around mail that carries its own.
	 */
	isFocused?: boolean;
	/** Rendered after the sender name (e.g. a trusted-sender badge). */
	senderBadge?: ReactNode;
	/** Trailing header content (date). */
	trailing?: ReactNode;
	/** Recipient line. */
	to?: ReactNode;
	/**
	 * One pane fills the screen, where only the arrow collapses the message:
	 * "folded" leaves the recipient line to a press on the sender.
	 */
	foldsTo?: "folded" | "shown";
	/** Row under the header (star / attachment / unread dot). */
	indicators?: ReactNode;
	/** Per-message action menu (kebab), right-aligned in the header. */
	actionMenu?: ReactNode;
	/** The message body: loading, failed, raw or the email itself. */
	body: ReactNode;
}) {
	const [toShown, setToShown] = useState(false);
	const onSenderClick =
		foldsTo === undefined
			? onHeaderClick
			: foldsTo === "folded"
				? () => setToShown(!toShown)
				: undefined;
	const sender = (
		<>
			<div className="flex items-baseline justify-between gap-2">
				<span className="text-dense font-semibold text-foreground">
					{message.fromName}
					{senderBadge}
				</span>
				{trailing}
			</div>
			<div className="text-xs text-faint">{message.fromEmail}</div>
			{to && (foldsTo !== "folded" || toShown) && (
				<div className="text-xs text-faint">{to}</div>
			)}
		</>
	);

	return (
		<div className="px-2 py-3 desktop:px-4">
			{/* The cursor rings the sender row, not the message. Around the message
			    it drew an accent line down both sides of every open email, which
			    reads as a card edge on mail that brings its own. The negative
			    margins hold the row exactly where it sits unringed. */}
			<div
				className={cn(
					"-mx-2 -my-1 flex items-start gap-3 rounded-md px-2 py-1",
					isFocused && "ring-1 ring-inset ring-primary/30",
				)}
			>
				{/* The chevron is the disclosure control, not a picture of one: it is
				    what a reader aims at to put a message away, so it carries the
				    collapse itself rather than sitting beside the sender block that
				    does. */}
				{onHeaderClick && (
					<Button
						variant="ghost"
						size="icon-xs"
						onClick={onHeaderClick}
						aria-expanded={true}
						aria-label="Collapse message"
						className="relative -mx-1.25 text-faint after:absolute after:-inset-2.5 aria-expanded:not-hover:bg-transparent aria-expanded:not-hover:text-faint"
					>
						<ChevronDown className="size-3.5" />
					</Button>
				)}
				<SenderAvatar name={message.fromName} />
				<div className="min-w-0 flex-1">
					{onSenderClick ? (
						<button
							type="button"
							onClick={onSenderClick}
							aria-expanded={foldsTo && toShown}
							className="w-full text-left"
						>
							{sender}
						</button>
					) : (
						sender
					)}
					{indicators}
				</div>
				{actionMenu && <div className="shrink-0">{actionMenu}</div>}
			</div>

			<MessageBodyRegion>{body}</MessageBodyRegion>
		</div>
	);
}
