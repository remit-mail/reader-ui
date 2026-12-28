import type { Meta, StoryObj } from "@storybook/react-vite";
import { SigningOut } from "./SigningOut";

/** A page that loads after signing out without a connection, while the server refuses. */
const meta: Meta<typeof SigningOut> = {
	title: "Playground/Shipped/Sign in/Signing out",
	component: SigningOut,
	parameters: { layout: "fullscreen" },
	args: { end: () => Promise.reject(new TypeError("Failed to fetch")) },
};
export default meta;

export const Default: StoryObj<typeof SigningOut> = {};
