import type { Meta, StoryObj } from "@storybook/react-vite";
import { HttpResponse, type HttpResponseResolver, http } from "msw";
import { expect, within } from "storybook/test";
import { AppStory } from "../../mocks/story-frame/AppStory";
import { mailHandlers } from "../../mocks/story-frame/mail-handlers";
import { mailWorld } from "../../mocks/story-frame/mail-world";

const connector = (answer: HttpResponseResolver) => ({
	msw: {
		handlers: [
			http.get("/.well-known/oauth-protected-resource/mcp", answer),
			...mailHandlers(mailWorld()),
		],
	},
});

const meta = {
	title: "Playground/Shipped/Settings/Connected apps",
	component: AppStory,
	args: { url: "/settings/connected-apps" },
	parameters: { layout: "fullscreen" },
} satisfies Meta<typeof AppStory>;
export default meta;

type Story = StoryObj<typeof meta>;

export const ConnectorOn: Story = {
	parameters: connector(() =>
		HttpResponse.json({
			resource: "https://mcp.example.com/mcp",
			authorization_servers: ["https://mcp.example.com"],
		}),
	),
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		await expect(
			await canvas.findByRole("link", { name: "Open connected apps" }),
		).toHaveAttribute("href", "https://mcp.example.com/apps");
	},
};

const explainsHowToTurnItOn: Story["play"] = async ({ canvasElement }) => {
	const canvas = within(canvasElement);
	await expect(await canvas.findByText(/^remit mcp enable/)).toBeVisible();
	await expect(
		canvas.queryByRole("link", { name: "Open connected apps" }),
	).toBeNull();
};

export const NoConnector: Story = {
	parameters: connector(() => new HttpResponse(null, { status: 404 })),
	play: explainsHowToTurnItOn,
};

/** The self-hosted web server answers an unknown path with the app's page. */
export const NoConnectorAnswersTheAppPage: Story = {
	tags: ["!dev"],
	parameters: connector(() => HttpResponse.html("<!doctype html>")),
	play: explainsHowToTurnItOn,
};

export const CheckFailed: Story = {
	parameters: connector(() => new HttpResponse(null, { status: 502 })),
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		await expect(
			await canvas.findByText("Couldn't check for connected apps"),
		).toBeVisible();
		await expect(canvas.getByRole("button", { name: "Retry" })).toBeVisible();
	},
};
