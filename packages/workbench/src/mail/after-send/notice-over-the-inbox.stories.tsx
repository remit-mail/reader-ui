import type { Meta, StoryObj } from "@storybook/react-vite";
import { mailHandlers } from "@/mocks/story-frame/mail-handlers";
import {
	HOUR,
	MINUTE,
	mailWorld,
	PERSONAL,
	threadRow,
} from "@/mocks/story-frame/mail-world";
import {
	type Mail,
	mayHaveBeenSent,
	notSent,
	threeNotSent,
	twoMayHaveBeenSent,
} from "./mails";
import { NoticeDrawing } from "./NoticeDrawing";

const threads = [
	["Ada", "Q3 planning", "Can we move the review to Thursday?"],
	["Amara", "The lease", "Here is the copy for you to sign."],
	[
		"Mira",
		"Dinner on Saturday?",
		"We are thinking of the new place, at seven.",
	],
	["Tomas", "Bike repair", "It's ready. You can pick it up until six."],
	["Yara", "Choir on Tuesday", "We start half an hour later this week."],
].map(([fromName = "", subject = "", snippet = ""], index) =>
	threadRow({
		id: `after-send-${index}`,
		accountId: PERSONAL,
		fromName,
		fromEmail: `${fromName.toLowerCase()}@example.org`,
		subject,
		snippet,
		category: "personal",
		ago: 20 * MINUTE + index * 3 * HOUR,
		isRead: index > 1,
	}),
);

/** The app behind the notice has the same mails, so its number beside Outbox is right. */
const over = (mails: Mail[]): Story => ({
	args: { mails },
	parameters: {
		msw: { handlers: mailHandlers(mailWorld({ threads, outbox: mails })) },
	},
});

const meta = {
	title: "Playground/Proposed/After Send/Notice over the inbox",
	tags: ["proposed"],
	component: NoticeDrawing,
	args: { url: "/mail/inbox", mails: [] },
	parameters: { layout: "fullscreen" },
} satisfies Meta<typeof NoticeDrawing>;
export default meta;

type Story = StoryObj<typeof meta>;

export const OneNotSent: Story = over([notSent]);

export const SeveralNotSent: Story = over(threeNotSent);

export const OneMayHaveBeenSent: Story = over([mayHaveBeenSent]);

export const SeveralMayHaveBeenSent: Story = over(twoMayHaveBeenSent);

/** Not sent comes first, here to three people, and the other one waits behind it. */
export const BothKinds: Story = over([
	{
		...notSent,
		toAddresses: ["jonas@example.org", "ada@example.com", "ken@example.org"],
	},
	mayHaveBeenSent,
]);
