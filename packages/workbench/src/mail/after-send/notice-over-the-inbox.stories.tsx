import type { Meta, StoryObj } from "@storybook/react-vite";
import {
	mayHaveBeenSent,
	notSent,
	threeNotSent,
	twoMayHaveBeenSent,
} from "./mails";
import { NoticeDrawing } from "./NoticeDrawing";

const meta = {
	title: "Playground/Proposed/After Send/Notice over the inbox",
	tags: ["proposed"],
	component: NoticeDrawing,
	args: { over: "inbox", mails: [] },
	parameters: { layout: "fullscreen" },
} satisfies Meta<typeof NoticeDrawing>;
export default meta;

type Story = StoryObj<typeof meta>;

export const OneNotSent: Story = { args: { mails: [notSent] } };

export const SeveralNotSent: Story = { args: { mails: threeNotSent } };

export const OneMayHaveBeenSent: Story = { args: { mails: [mayHaveBeenSent] } };

export const SeveralMayHaveBeenSent: Story = {
	args: { mails: twoMayHaveBeenSent },
};

/** Not sent comes first, here to three people, and the other one waits behind it. */
export const BothKinds: Story = {
	args: {
		mails: [
			{
				...notSent,
				toAddresses: ["jonas@example.org", "ada@example.com"],
				bccAddresses: ["ken@example.org"],
			},
			mayHaveBeenSent,
		],
	},
};
