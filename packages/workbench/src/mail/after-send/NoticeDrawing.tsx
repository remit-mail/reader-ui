import {
	DESKTOP_MEDIA_QUERY,
	MessageListPane,
	PageBanner,
	type ThreadRowData,
	useMatchMedia,
} from "@remit/ui";
import { useState } from "react";
import { AppStory } from "@/mocks/story-frame/AppStory";
import { STORY_WEEK } from "@/mocks/story-frame/calendar-story-fixtures";
import { type Mail, noticesOf } from "./mails";
import { OutboxDrawing, toCheckOf } from "./OutboxDrawing";
import { Shell } from "./Shell";

const INBOX: ThreadRowData[] = [
	["Ada", "Q3 planning", "Can we move the review to Thursday?", "14:40"],
	["Amara", "The lease", "Here is the copy for you to sign.", "11:40"],
	["Mira", "Dinner on Saturday?", "The new place, around seven?", "08:40"],
	["Tomas", "Bike repair", "It's ready. Pick it up until six.", "23 Sept"],
	["Yara", "Choir on Tuesday", "We start half an hour later.", "23 Sept"],
].map(([fromName = "", subject = "", snippet = "", timeLabel = ""], index) => ({
	id: `inbox-${index}`,
	fromName,
	fromEmail: `${fromName.toLowerCase()}@example.org`,
	subject,
	snippet,
	timeLabel,
	isRead: index > 1,
}));

function Inbox({
	mails,
	onOpenOutbox,
}: {
	mails: Mail[];
	onOpenOutbox: () => void;
}) {
	return (
		<Shell
			place="inbox"
			toCheck={toCheckOf(mails)}
			onOpenOutbox={onOpenOutbox}
			list={
				<MessageListPane
					listTitle="Unified inbox"
					listMeta="2 unread"
					sections={[{ id: "inbox", threads: INBOX }]}
					flatList
					isDesktop={useMatchMedia(DESKTOP_MEDIA_QUERY)}
				/>
			}
		/>
	);
}

export interface NoticeDrawingProps {
	mails: Mail[];
	/** The calendar is the app as it is today. */
	over: "inbox" | "calendar";
}

/** The notices these mails give. The button of a notice goes on to the Outbox. */
export function NoticeDrawing({ mails, over }: NoticeDrawingProps) {
	const [notices, setNotices] = useState(() => noticesOf(mails));
	const [outbox, setOutbox] = useState<{ openId?: string }>();
	if (outbox) return <OutboxDrawing mails={mails} {...outbox} />;

	const open = (noticeId: string) => {
		const about = mails.filter((mail) =>
			noticesOf([mail]).some(({ id }) => id === noticeId),
		);
		setOutbox({
			openId: about.length === 1 ? about[0]?.outboxMessageId : undefined,
		});
	};
	return (
		<>
			<PageBanner
				entries={notices.map((notice) => ({
					...notice,
					onRetry: () => open(notice.id),
				}))}
				onDismiss={(id) =>
					setNotices((current) => current.filter((notice) => notice.id !== id))
				}
			/>
			{over === "calendar" ? (
				<AppStory url={STORY_WEEK} />
			) : (
				<Inbox mails={mails} onOpenOutbox={() => setOutbox({})} />
			)}
		</>
	);
}
