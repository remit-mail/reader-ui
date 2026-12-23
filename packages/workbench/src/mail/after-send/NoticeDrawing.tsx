import { PageBanner } from "@remit/ui";
import { useState } from "react";
import { AppStory } from "@/mocks/story-frame/AppStory";
import { type Mail, noticesOf } from "./mails";
import { OutboxDrawing } from "./OutboxDrawing";

/**
 * The notices these mails give, over the app as it is today. The button of a
 * notice goes on to the drawn Outbox.
 */
export function NoticeDrawing({ url, mails }: { url: string; mails: Mail[] }) {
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
			<AppStory url={url} />
		</>
	);
}
