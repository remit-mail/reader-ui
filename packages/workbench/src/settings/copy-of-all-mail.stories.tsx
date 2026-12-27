import type { Meta, StoryObj } from "@storybook/react-vite";
import { mailHandlers } from "@/mocks/story-frame/mail-handlers";
import { mailWorld } from "@/mocks/story-frame/mail-world";
import { CopyOfAllMail } from "./CopyOfAllMail";

const meta = {
	title: "Playground/Proposed/Copy of all mail",
	tags: ["proposed"],
	component: CopyOfAllMail,
	parameters: {
		layout: "fullscreen",
		msw: { handlers: mailHandlers(mailWorld()) },
	},
} satisfies Meta<typeof CopyOfAllMail>;
export default meta;

type Story = StoryObj<typeof meta>;

export const BeingMade: Story = { args: { copy: { state: "making" } } };

export const Ready: Story = {
	args: { copy: { state: "ready", downloadBefore: "25 January 2027" } },
};

export const ReadyWithMissingMails: Story = {
	args: {
		copy: {
			state: "ready",
			downloadBefore: "25 January 2027",
			missingMails: 3,
		},
	},
};

export const Failed: Story = {
	args: {
		copy: {
			state: "failed",
			errorMessage: "The mail store didn't answer in time.",
		},
	},
};
