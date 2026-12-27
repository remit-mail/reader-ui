import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, within } from "storybook/test";
import { McpDevicePage } from "./mcp-device-page.js";
import { mcpErrorFixture, mcpPermissionsFixture } from "./mcp-fixtures.js";

const meta: Meta<typeof McpDevicePage> = {
	title: "Playground/Shipped/MCP/McpDevicePage",
	component: McpDevicePage,
	parameters: { layout: "fullscreen" },
	args: { appUrl: "https://mail.example.com" },
};
export default meta;

type Story = StoryObj<typeof McpDevicePage>;

export const EnterCode: Story = {
	args: { state: { kind: "enter", userCode: "" } },
};

export const UnknownCode: Story = {
	args: {
		state: {
			kind: "enter",
			userCode: "WXYZ-1234",
			error: {
				message: "That code is not valid or has expired.",
				fix: "Run remit mcp login again and enter the new code.",
				reportUrl: mcpErrorFixture.reportUrl,
			},
		},
	},
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		await expect(canvas.getByRole("alert")).toHaveTextContent(
			"Run remit mcp login again",
		);
		await expect(canvas.getByLabelText("Code")).toHaveValue("WXYZ-1234");
	},
};

export const Confirm: Story = {
	args: { state: { kind: "confirm", userCode: "ABCD-EFGH" } },
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		await expect(canvas.getByText("ABCD-EFGH")).toBeVisible();
		await expect(canvas.getByRole("button", { name: "Approve" })).toBeVisible();
		await expect(canvas.getByRole("button", { name: "Deny" })).toBeVisible();
	},
};

export const ConfirmNamedDevice: Story = {
	args: {
		state: {
			kind: "confirm",
			userCode: "ABCD-EFGH",
			clientName: "remit on studio-laptop",
			permissions: mcpPermissionsFixture,
		},
	},
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		await expect(canvas.getByText("remit on studio-laptop")).toBeVisible();
		await expect(canvas.getByText("Read your mail")).toBeVisible();
	},
};

export const Approved: Story = {
	args: { state: { kind: "approved" } },
	play: async ({ canvasElement }) => {
		await expect(
			within(canvasElement).getByRole("link", {
				name: "Manage connected apps",
			}),
		).toHaveAttribute(
			"href",
			"https://mail.example.com/settings/connected-apps",
		);
	},
};

export const Denied: Story = {
	args: { state: { kind: "denied" } },
};
