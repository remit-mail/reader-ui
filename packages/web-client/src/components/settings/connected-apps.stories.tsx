import type {
	ConnectedAppOperationsListConnectedAppsResponse,
	RemitImapConnectedApp,
} from "@remit/api-http-client/types.gen.ts";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { onlineManager } from "@tanstack/react-query";
import { type HttpHandler, HttpResponse, http } from "msw";
import { expect, userEvent, within } from "storybook/test";
import { AppStory } from "../../mocks/story-frame/AppStory";
import { mailHandlers } from "../../mocks/story-frame/mail-handlers";
import { mailWorld } from "../../mocks/story-frame/mail-world";
import { withRuntimeConfig } from "../../mocks/story-frame/session";

const METADATA = "/.well-known/oauth-protected-resource/mcp";
const phone = { viewport: { value: "mobile", isRotated: false } };

const claude: RemitImapConnectedApp = {
	clientId: "client-claude-ai",
	name: "Claude",
	permissions: [
		{ scope: "mail:read", description: "Read your mail, drafts and outbox" },
		{
			scope: "mail:rules",
			description: "Create and change folders and filters, and move mail",
		},
		{
			scope: "offline_access",
			description: "Stay connected until you disconnect it",
		},
	],
	connectedAt: Date.UTC(2026, 9, 12, 12),
};

const commandLine: RemitImapConnectedApp = {
	clientId: "client-command-line",
	name: "remit on studio-laptop",
	permissions: claude.permissions.slice(0, 1),
	connectedAt: Date.UTC(2026, 9, 20, 12),
};

const connectorOn = http.get(METADATA, () =>
	HttpResponse.json({ resource: "https://mcp.example.com/mcp" }),
);

/** A server with these apps, which forgets the ones that are disconnected. */
const connected = (
	...connectedApps: RemitImapConnectedApp[]
): HttpHandler[] => {
	let apps = connectedApps;
	return [
		connectorOn,
		http.get("/api/connected-apps", () =>
			HttpResponse.json<ConnectedAppOperationsListConnectedAppsResponse>({
				items: apps,
			}),
		),
		http.delete("/api/connected-apps/:clientId", ({ params }) => {
			apps = apps.filter(({ clientId }) => clientId !== params.clientId);
			return new HttpResponse(null, { status: 204 });
		}),
	];
};

const server = (...handlers: HttpHandler[]) => ({
	msw: { handlers: [...handlers, ...mailHandlers(mailWorld())] },
});

const meta = {
	title: "Playground/Shipped/Settings/Connected apps",
	component: AppStory,
	args: { url: "/settings/connected-apps" },
	parameters: { layout: "fullscreen" },
} satisfies Meta<typeof AppStory>;
export default meta;

type Story = StoryObj<typeof meta>;

export const TwoApps: Story = {
	parameters: server(...connected(claude, commandLine)),
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		await expect(
			await canvas.findByRole("button", {
				name: "Disconnect remit on studio-laptop",
			}),
		).toBeVisible();
		await expect(
			canvas.getByText("Connected on October 12, 2026"),
		).toBeVisible();
	},
};

export const TwoAppsOnAPhone: Story = {
	parameters: server(...connected(claude, commandLine)),
	globals: phone,
};

const disconnectClaude: Story["play"] = async ({ canvasElement }) => {
	await userEvent.click(
		await within(canvasElement).findByRole("button", {
			name: "Disconnect Claude",
		}),
	);
};

export const JustDisconnected: Story = {
	parameters: server(...connected(claude, commandLine)),
	globals: phone,
	play: async (context) => {
		await disconnectClaude(context);
		const canvas = within(context.canvasElement);
		const outcome = await canvas.findByText(
			"Disconnected Claude. It can no longer use your mail.",
		);
		await expect(outcome.closest("[role=status]")).toHaveFocus();
		await expect(
			canvas.queryByRole("button", { name: "Disconnect Claude" }),
		).toBeNull();
		await expect(
			canvas.getByRole("button", { name: "Disconnect remit on studio-laptop" }),
		).toBeEnabled();
	},
};

export const DisconnectFailed: Story = {
	parameters: server(
		http.delete("/api/connected-apps/:clientId", () => HttpResponse.error()),
		...connected(claude, commandLine),
	),
	play: async (context) => {
		await disconnectClaude(context);
		const canvas = within(context.canvasElement);
		await expect(
			await canvas.findByText("Couldn't disconnect Claude"),
		).toBeVisible();
		await expect(
			canvas.getByRole("button", { name: "Disconnect Claude" }),
		).toBeEnabled();
	},
};

export const NoApps: Story = {
	parameters: server(...connected()),
	play: async ({ canvasElement }) => {
		await expect(
			await within(canvasElement).findByText(/^No apps are connected\./),
		).toBeVisible();
	},
};

const connectorOff = server(
	http.get(METADATA, () => new HttpResponse(null, { status: 404 })),
);

export const NoConnector: Story = {
	parameters: connectorOff,
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		await expect(await canvas.findByText("remit mcp enable")).toBeVisible();
	},
};

/** Nobody who uses a hosted version has the command. */
export const NoConnectorOnAManagedHost: Story = {
	beforeEach: withRuntimeConfig({ updateMode: "managed" }),
	parameters: connectorOff,
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		await expect(
			await canvas.findByText("No connector found at this address"),
		).toBeVisible();
		await expect(canvas.queryByText(/remit mcp/)).toBeNull();
	},
};

const saysTheCheckFailed: Story["play"] = async ({ canvasElement }) => {
	const canvas = within(canvasElement);
	await expect(
		await canvas.findByText("Couldn't check for connected apps"),
	).toBeVisible();
	await expect(canvas.getByRole("button", { name: "Retry" })).toBeVisible();
	await expect(canvas.queryByText(/^remit mcp enable/)).toBeNull();
	await expect(canvas.queryByText(/^No apps are connected/)).toBeNull();
};

export const ListFailed: Story = {
	parameters: server(
		connectorOn,
		http.get(
			"/api/connected-apps",
			() => new HttpResponse(null, { status: 503 }),
		),
	),
	play: saysTheCheckFailed,
};

/** A page with status 200, such as a proxy's maintenance page, says nothing. */
export const CheckAnswersAPage: Story = {
	tags: ["!dev"],
	parameters: server(
		http.get(METADATA, () => HttpResponse.html("<!doctype html>")),
	),
	play: saysTheCheckFailed,
};

export const NoConnection: Story = {
	tags: ["!dev"],
	parameters: server(...connected(claude)),
	beforeEach: () => {
		onlineManager.setOnline(false);
		return () => onlineManager.setOnline(true);
	},
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		await expect(
			await canvas.findByText("These settings load when you're online."),
		).toBeVisible();
		await expect(canvas.queryByText(/^No apps are connected/)).toBeNull();
	},
};
