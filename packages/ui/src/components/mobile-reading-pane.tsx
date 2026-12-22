import { type ReactNode, useState } from "react";
import { ArrowLeft, Info } from "../icons.js";
import { cn } from "../lib/cn.js";
import type { ThreadData } from "./app-shell-types.js";
import {
	type IntelligenceData,
	IntelligencePanel,
} from "./intelligence-panel.js";
import { MobileMessageActionBar } from "./mobile-message-action-bar.js";
import { CollapsedMessage, ExpandedMessage } from "./reading-pane.js";
import { SidePanel } from "./side-panel.js";
import { Button } from "./ui/button.js";
import {
	SWIPE,
	type SwipeSide,
	useSwipeNavigation,
} from "./ui/use-swipe-navigation.js";

/**
 * What the host answers for a message. A verb left out is not offered on the
 * message's action bar rather than rendered against nothing.
 */
export interface MobileReadingMessageActions {
	/** Expand / collapse a message row. */
	onToggleExpand?: (id: string) => void;
	onReply?: (id: string) => void;
	onReplyAll?: (id: string) => void;
	onForward?: (id: string) => void;
	onToggleStar?: (id: string) => void;
	onDelete?: (id: string) => void;
	onToggleRead?: (id: string) => void;
	/** Per-message move-to-folder trigger (the app supplies the folder picker). */
	moveSlot?: (id: string) => ReactNode;
}

export interface MobileReadingPaneProps {
	/** Names the open conversation. The reading area starts afresh on another one. */
	id: string;
	thread: ThreadData;
	/** Back to the message list. */
	onBack: () => void;
	/**
	 * Intelligence for the active (expanded) message. Drives the single top-bar
	 * toggle; in a multi-message thread the caller passes the data for whichever
	 * message is currently expanded. Omit to hide the toggle.
	 */
	intelligence?: IntelligenceData;
	/** Controlled open state for the intelligence sheet. Omit for internal state. */
	intelligenceOpen?: boolean;
	onToggleIntelligence?: () => void;
	actions?: MobileReadingMessageActions;
	/**
	 * Live message content. When provided it replaces the static
	 * `thread.messages` rendering so the app can inject its own message cards
	 * (each expanded card owns its `MobileMessageActionBar`). `thread.subject`
	 * still drives the top bar.
	 */
	children?: ReactNode;
	/** The mail a swipe brings in from either side. Omit it where there is none. */
	next?: NeighbourMail;
	previous?: NeighbourMail;
	/** What a swipe past the last mail says, while the list may hold more. */
	pastLast?: string;
	/** Off while the reader writes: a swipe would leave what they are writing. */
	swipes?: boolean;
}

export interface NeighbourMail {
	from: string;
	subject: string;
	snippet: string;
	onOpen: () => void;
}

const NO_MORE = "No more mail";

/** What comes in beside the open mail while a finger moves it aside. */
function MailComingIn({
	side,
	mail,
	nothing,
}: {
	side: SwipeSide;
	mail: NeighbourMail | undefined;
	nothing: string;
}) {
	const fromRight = (side === "next") === (SWIPE.next === "left");
	return (
		<div
			aria-hidden="true"
			className={cn(
				"absolute inset-y-0 flex w-full",
				fromRight ? "left-full" : "right-full justify-end",
			)}
			style={{ [fromRight ? "marginLeft" : "marginRight"]: SWIPE.gap }}
		>
			{mail ? (
				<div className="grid flex-1 content-start gap-4 p-5">
					<div>
						<p className="font-semibold">{mail.subject}</p>
						<p className="text-dense text-muted-foreground">{mail.from}</p>
					</div>
					<p className="text-dense">{mail.snippet}</p>
				</div>
			) : (
				<p className="w-20 self-center text-center text-dense text-muted-foreground">
					{nothing}
				</p>
			)}
		</div>
	);
}

/**
 * The narrow-width (single-pane) mobile reading view, and the one shared shell
 * every mobile reading mock composes. The chrome is fixed: a top app bar with
 * back, the email subject and — its only other control — the intelligence
 * toggle for the active message. Each expanded message carries its own
 * `MobileMessageActionBar` (reply / star / move / delete / overflow); collapsed
 * rows carry none. There is no thread-level reply footer — reply belongs to the
 * message it answers. Feed it a `thread` and per-message `actions`; it owns the
 * layout so no mock hand-rolls it.
 */
export function MobileReadingPane({
	thread,
	onBack,
	intelligence,
	intelligenceOpen,
	onToggleIntelligence,
	actions,
	children,
	id,
	next,
	previous,
	pastLast = NO_MORE,
	swipes = true,
}: MobileReadingPaneProps) {
	const swipe = useSwipeNavigation({
		item: id,
		onNext: next?.onOpen,
		onPrevious: previous?.onOpen,
		enabled: swipes,
	});
	const [localIntelligenceOpen, setLocalIntelligenceOpen] = useState(false);
	const controlled = onToggleIntelligence !== undefined;
	const isOpen = controlled
		? (intelligenceOpen ?? false)
		: localIntelligenceOpen;
	const showIntelligenceToggle = Boolean(intelligence) || controlled;

	const toggleIntelligence = () => {
		if (controlled) {
			onToggleIntelligence?.();
			return;
		}
		setLocalIntelligenceOpen((value) => !value);
	};

	const closeIntelligence = () => {
		if (controlled) {
			if (isOpen) onToggleIntelligence?.();
			return;
		}
		setLocalIntelligenceOpen(false);
	};

	return (
		<article className="flex h-full w-full min-w-0 flex-col bg-background">
			<header className="flex h-10 shrink-0 items-center gap-2 border-b border-border bg-card px-3">
				<Button
					variant="ghost"
					size="icon-sm"
					onClick={onBack}
					aria-label="Back to messages"
					className="-ml-1 shrink-0"
				>
					<ArrowLeft />
				</Button>
				<h2 className="min-w-0 flex-1 truncate text-dense font-semibold text-foreground">
					{thread.subject}
				</h2>
				{showIntelligenceToggle && (
					<Button
						variant="ghost"
						size="icon-sm"
						onClick={toggleIntelligence}
						aria-label={
							isOpen ? "Hide intelligence panel" : "Show intelligence panel"
						}
						aria-pressed={isOpen}
						title="Intelligence"
						className={cn(
							"shrink-0",
							isOpen && "tint [--c:var(--fabric-accent)]",
						)}
					>
						<Info />
					</Button>
				)}
			</header>

			<div className="min-h-0 flex-1 overflow-hidden">
				<div ref={swipe.moves} className="relative h-full">
					{swipe.side && (
						<MailComingIn
							side={swipe.side}
							mail={swipe.side === "next" ? next : previous}
							nothing={swipe.side === "next" ? pastLast : NO_MORE}
						/>
					)}
					<div key={id} className="h-full overflow-y-auto" {...swipe.bind()}>
						{/* Newest first, as on the wide pane. */}
						{children ??
							[...thread.messages].reverse().map((message) => {
								const bind = (handler?: (id: string) => void) =>
									handler ? () => handler(message.id) : undefined;

								if (!message.expanded) {
									return (
										<CollapsedMessage
											key={message.id}
											message={message}
											onClick={bind(actions?.onToggleExpand)}
										/>
									);
								}

								return (
									<ExpandedMessage
										key={message.id}
										message={message}
										warning={thread.warning}
										onHeaderClick={bind(actions?.onToggleExpand)}
										actionBar={
											<MobileMessageActionBar
												hasThread
												onReply={bind(actions?.onReply)}
												onReplyAll={bind(actions?.onReplyAll)}
												onForward={bind(actions?.onForward)}
												onToggleStar={bind(actions?.onToggleStar)}
												onDelete={bind(actions?.onDelete)}
												onToggleRead={bind(actions?.onToggleRead)}
												moveSlot={actions?.moveSlot?.(message.id)}
											/>
										}
									/>
								);
							})}
					</div>
				</div>
			</div>

			{intelligence && !controlled && (
				<SidePanel
					open={isOpen}
					onClose={closeIntelligence}
					title="Intelligence"
					fill
				>
					<IntelligencePanel data={intelligence} />
				</SidePanel>
			)}
		</article>
	);
}
