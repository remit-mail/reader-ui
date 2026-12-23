import type { Meta, StoryObj } from "@storybook/react-vite";
import { mailHandlers } from "@/mocks/story-frame/mail-handlers";
import { mailWorld } from "@/mocks/story-frame/mail-world";
import { Invitation } from "./Invitation";

const meta = {
	title: "Playground/Proposed/Google/Invitation",
	tags: ["proposed"],
	component: Invitation,
	parameters: {
		layout: "fullscreen",
		msw: { handlers: mailHandlers(mailWorld()) },
	},
} satisfies Meta<typeof Invitation>;
export default meta;

type Story = StoryObj<typeof meta>;

export const NotAnswered: Story = {};

export const AnswerOnItsWay: Story = {
	args: { answer: "accepted", state: "sending" },
};

export const Answered: Story = { args: { answer: "accepted" } };

export const DidNotReachGoogle: Story = {
	args: { answer: "accepted", state: "not reached" },
};

export const NotAtGoogle: Story = { args: { state: "not at Google" } };

export const AnotherChangeFirst: Story = { args: { state: "held" } };
