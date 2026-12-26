import type { ReactNode } from "react";
import { cn } from "../lib/cn.js";
import { NoticePlace } from "./notice-place.js";
import { PhoneReadingHeader } from "./phone-reading-header.js";
import {
	SWIPE,
	type SwipeSide,
	useSwipeNavigation,
} from "./ui/use-swipe-navigation.js";

export interface MobileReadingPaneProps {
	/** Names the open conversation. The reading area starts afresh on another one. */
	id: string;
	subject: string;
	/** Back to the message list. */
	onBack: () => void;
	children?: ReactNode;
	/** The bar at the foot, a `ReadingBar`. The email scrolls behind it. */
	bar?: ReactNode;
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

/** What the bar takes: its height, the strip below it and its line about the email. */
const ABOVE_BAR =
	"px-2 pb-[calc(max(1rem,env(safe-area-inset-bottom,0px))+4rem)] group-has-data-bar-notice/pane:pb-[calc(max(1rem,env(safe-area-inset-bottom,0px))+6.5rem)]";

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
 * An open email where one pane fills the screen: its subject and the way back on
 * top, the email itself, and the bar that acts on it under the thumb.
 */
export function MobileReadingPane({
	id,
	subject,
	onBack,
	children,
	bar,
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

	return (
		<article className="group/pane relative flex h-full w-full min-w-0 flex-col bg-background">
			{/* First in the page, so the place of a reply that is being written wins. */}
			<NoticePlace className={cn("order-last", bar && ABOVE_BAR)} />
			<PhoneReadingHeader subject={subject} onBack={onBack} />

			<div className="min-h-0 flex-1 overflow-hidden">
				<div ref={swipe.moves} className="relative h-full">
					{swipe.side && (
						<MailComingIn
							side={swipe.side}
							mail={swipe.side === "next" ? next : previous}
							nothing={swipe.side === "next" ? pastLast : NO_MORE}
						/>
					)}
					<div
						key={id}
						className={cn("h-full overflow-y-auto", bar && "pb-40")}
						{...swipe.bind()}
					>
						{children}
					</div>
				</div>
			</div>

			{/* A finger can reach the bar while the next mail still slides in. The
			    bar then acts on that one, and never on the mail that leaves. */}
			{bar && (
				<div
					className="contents"
					onPointerDownCapture={swipe.arrive}
					onClickCapture={(event) => {
						if (swipe.isLeaving()) event.stopPropagation();
					}}
				>
					{bar}
				</div>
			)}
		</article>
	);
}
