import type { Meta, StoryObj } from "@storybook/react-vite";
import { type HttpHandler, HttpResponse, http } from "msw";
import { expect, fireEvent, userEvent, waitFor, within } from "storybook/test";
import { AppStory } from "../../mocks/story-frame/AppStory";
import { mailHandlers } from "../../mocks/story-frame/mail-handlers";
import {
	mailboxIdFor,
	mailWorld,
	threadRow,
	WORK,
} from "../../mocks/story-frame/mail-world";
import { longPress } from "../../mocks/story-frame/touch";
import { makeLabel } from "../../test-support/fixtures";

const phone = { viewport: { value: "mobile", isRotated: false } };
const routeLoad = { timeout: 5000 };
const INBOX = mailboxIdFor(WORK, "Inbox");

const world = () =>
	mailWorld({
		labels: [
			makeLabel({ labelId: "lbl-project", name: "Projects", color: "Green" }),
		],
		threads: Array.from({ length: 230 }, (_, index) =>
			threadRow({
				id: `invoice-${index}`,
				accountId: WORK,
				fromName: "Northwind Billing",
				fromEmail: "billing@northwind.example",
				subject: `Invoice #${1230 - index}`,
				snippet: "The invoice for this month is attached.",
				category: "transactional",
				ago: (index + 1) * 60 * 60_000,
			}),
		),
	});

const answering = (...first: HttpHandler[]) => ({
	msw: {
		handlers: [...first, ...mailHandlers(world(), { pageSize: 50 })],
	},
});

/**
 * Every message a search finds, also the ones the list has not loaded. The list
 * loads 50 at a time, and the search finds 230.
 */
const meta = {
	title: "Playground/Shipped/Mail/Whole search",
	component: AppStory,
	args: { url: `/mail/${INBOX}?q=invoice` },
	parameters: { layout: "fullscreen", ...answering() },
} satisfies Meta<typeof AppStory>;
export default meta;

type Story = StoryObj<typeof meta>;

const page = () => within(document.body);

/** The bar's "Select all", which a phone shows once a row is held. */
const pressSelectAll = async () => {
	const row = await page().findByRole(
		"option",
		{ name: /Invoice #1230/ },
		routeLoad,
	);
	if (window.innerWidth < 768) await longPress(row);
	await userEvent.click(
		await page().findByRole("checkbox", { name: "Select all" }),
	);
	await userEvent.click(
		await page().findByRole("button", { name: /Select all matching/ }),
	);
};

const selectAll = async () => {
	await pressSelectAll();
	await page().findByText(/All 230 matching/, {}, routeLoad);
};

const applyLabel = async () => {
	await selectAll();
	await userEvent.click(page().getByRole("button", { name: "More actions" }));
	await userEvent.click(
		await page().findByRole("menuitem", { name: /Apply label/ }),
	);
	await userEvent.click(
		await page().findByRole("menuitem", { name: "Projects" }),
	);
};

const pressDelete = async () => {
	await userEvent.click(
		page().getByRole("button", { name: "Move selected messages to Trash" }),
	);
	await userEvent.click(
		await page().findByRole("button", { name: "Continue" }),
	);
	await userEvent.click(await page().findByRole("button", { name: "Delete" }));
};

const laterRow = () =>
	page().findByRole("option", { name: /Invoice #1180/ }, routeLoad);

/** The rows that load while the list scrolls are ticked as well. */
export const Selected: Story = {
	play: async () => {
		await selectAll();
		const list = page().getByRole("listbox");
		list.scrollTop = list.scrollHeight;
		fireEvent.scroll(list);
		await expect(await laterRow()).toHaveAttribute("aria-selected", "true");
		await expect(page().getByText(/All 230 matching/)).toBeVisible();
	},
};

/** They stay ticked beside the wizard while the delete goes on. */
export const Deleting: Story = {
	parameters: answering(
		http.post("/api/messages/delete", () => new Promise<never>(() => {})),
	),
	play: async (context) => {
		await Selected.play?.(context);
		await pressDelete();
		await expect(
			await page().findByRole("button", { name: "Stop the run" }),
		).toBeVisible();
		const later = page().getByRole("option", {
			name: /Invoice #1180/,
			hidden: true,
		});
		await expect(later).toHaveAttribute("aria-selected", "true");
	},
};

export const SelectedOnThePhone: Story = {
	globals: phone,
	play: async () => {
		await selectAll();
		await expect(
			page().getByRole("button", { name: "Clear selection" }).offsetHeight,
		).toBeGreaterThanOrEqual(44);
	},
};

export const Labelling: Story = {
	globals: phone,
	parameters: answering(
		http.post("/api/messages/labels", () => new Promise<never>(() => {})),
	),
	play: async () => {
		await applyLabel();
		await expect(await page().findByText("Labelling 0 of 230…")).toBeVisible();
		await expect(page().getByRole("button", { name: "Stop" })).toBeVisible();
	},
};

/** The last call got no answer, so the messages in it may have the label. */
export const LabelNotConfirmed: Story = {
	parameters: answering(
		http.post("/api/messages/labels", async ({ request }) => {
			const { messageIds } = (await request.clone().json()) as {
				messageIds: string[];
			};
			return messageIds.length < 100 ? HttpResponse.error() : undefined;
		}),
	),
	play: async () => {
		await applyLabel();
		await expect(
			await page().findByText(
				"Stopped after 200 — some messages may not have been labelled",
			),
		).toBeVisible();
		await expect(page().getByText("Remit got no answer.")).toBeVisible();
		await expect(page().getByText(/All 230 matching/)).toBeVisible();
	},
};

export const LabelNotConfirmedOnThePhone: Story = {
	...LabelNotConfirmed,
	globals: phone,
};

export const CountGotNoAnswer: Story = {
	parameters: answering(
		http.get("/api/mailboxes/:mailboxId/threads/search", ({ request }) =>
			new URL(request.url).searchParams.get("limit") === "500"
				? HttpResponse.error()
				: undefined,
		),
	),
	play: async () => {
		await pressSelectAll();
		await expect(
			await page().findByText("Remit got no answer. Try again."),
		).toBeVisible();
	},
};

/** The account had no Trash. Once it is chosen, the wizard shows the delete. */
export const DeletingOnceTrashIsSet: Story = {
	globals: phone,
	parameters: (() => {
		let isSet = false;
		return answering(
			http.put("/api/accounts/:accountId/folder-roles/:role", () => {
				isSet = true;
				return HttpResponse.json({});
			}),
			http.post("/api/messages/delete", () =>
				isSet
					? new Promise<never>(() => {})
					: HttpResponse.json(
							{
								status: 409,
								message: "No folder is set as Trash",
								code: "folder_role_unresolved",
								details: { reason: "none", role: "Trash", accountId: WORK },
							},
							{ status: 409 },
						),
			),
		);
	})(),
	play: async () => {
		await selectAll();
		await pressDelete();
		await userEvent.click(
			await page().findByRole("treeitem", { name: /Set Archive/ }, routeLoad),
		);
		await userEvent.click(
			page().getByRole("button", { name: /^Set as Trash and delete/ }),
		);
		await waitFor(() =>
			expect(page().queryByText("No folder is set as Trash")).toBeNull(),
		);
		await expect(
			page().getByRole("button", { name: "Stop the run" }),
		).toBeVisible();
	},
};
