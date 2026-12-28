import type { Meta, StoryObj } from "@storybook/react-vite";
import { SigningOut } from "./SigningOut";

/** What a sign-out without a connection leads to, until the server answers. */
const meta: Meta<typeof SigningOut> = {
	title: "Playground/Shipped/Sign in/Signing out without a connection",
	component: SigningOut,
	parameters: { layout: "fullscreen" },
	args: { end: () => Promise.reject(new TypeError("Failed to fetch")) },
};
export default meta;

export const Default: StoryObj<typeof SigningOut> = {};
