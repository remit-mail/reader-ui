import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, spyOn, userEvent, within } from "storybook/test";
import {
	getOfflineRuntime,
	installOfflineRuntime,
} from "../../lib/offline-runtime";
import { installOfflineSupport } from "../../lib/offline-support";
import { AppStory } from "../../mocks/story-frame/AppStory";
import { mailHandlers } from "../../mocks/story-frame/mail-handlers";
import { mailWorld } from "../../mocks/story-frame/mail-world";
import { withRuntimeConfig } from "../../mocks/story-frame/session";

const MIB = 1048576;

const meta = {
	title: "Playground/Shipped/Settings/Advanced/Downloads",
	component: AppStory,
	args: { url: "/settings/advanced" },
	parameters: {
		layout: "fullscreen",
		msw: { handlers: mailHandlers(mailWorld()) },
	},
	beforeEach: () => {
		localStorage.removeItem("remit:background-refresh-off");
		installOfflineRuntime({ sessionUrl: "/api/session" });
		spyOn(navigator.storage, "estimate").mockResolvedValue({ usage: 12 * MIB });
		return () => {
			installOfflineRuntime();
			localStorage.removeItem("remit:background-refresh-off");
		};
	},
} satisfies Meta<typeof AppStory>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Downloads: Story = {
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		const runtime = getOfflineRuntime()!;
		await expect(
			await canvas.findByText("Storage used by this app: 12.0 MiB"),
		).toBeVisible();

		// A saved message measures the storage again while the page is open.
		spyOn(navigator.storage, "estimate").mockResolvedValue({ usage: 24 * MIB });
		await runtime.storage();
		await expect(
			await canvas.findByText("Storage used by this app: 24.0 MiB"),
		).toBeVisible();
	},
};

export const BackgroundRefreshOff: Story = {
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		await userEvent.click(
			await canvas.findByRole("button", {
				name: "Turn off background refresh",
			}),
		);
		await expect(
			await canvas.findByText("Background refresh is off"),
		).toBeVisible();
	},
};

export const OfflineOff: Story = {
	beforeEach: () => {
		installOfflineRuntime();
		installOfflineSupport(Promise.resolve(true));
		localStorage.setItem("remit:offline", "no");
		return () => localStorage.removeItem("remit:offline");
	},
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		await expect(
			await canvas.findByRole("checkbox", {
				name: "Make email available offline",
			}),
		).not.toBeChecked();
		await expect(
			canvas.queryByRole("button", { name: "Remove downloads" }),
		).toBeNull();
	},
};

const refused = (): void => {
	installOfflineRuntime();
	installOfflineSupport(Promise.resolve(false));
};

/** The server signs its own certificate, and this browser doesn't trust it yet. */
export const CertificateNotTrusted: Story = {
	beforeEach: [refused, withRuntimeConfig({ tlsMode: "internal" })],
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		await expect(
			await canvas.findByText(/first has to trust the certificate/),
		).toBeVisible();
		await expect(canvas.queryByRole("checkbox")).toBeNull();
	},
};

export const PlainHttp: Story = {
	beforeEach: () => {
		refused();
		Object.defineProperty(window, "isSecureContext", {
			configurable: true,
			value: false,
		});
		return () => Reflect.deleteProperty(window, "isSecureContext");
	},
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		await expect(
			await canvas.findByText(/this server needs https/),
		).toBeVisible();
		await expect(canvas.queryByRole("checkbox")).toBeNull();
	},
};
