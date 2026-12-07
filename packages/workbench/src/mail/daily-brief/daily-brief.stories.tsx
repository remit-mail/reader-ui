import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, userEvent, waitFor, within } from "storybook/test";
import { AppStory } from "@/mocks/story-frame/AppStory";
import { mailHandlers } from "@/mocks/story-frame/mail-handlers";
import { mailWorld, newsletterBacklog } from "@/mocks/story-frame/mail-world";
import { longPress } from "@/mocks/story-frame/touch";

const world = mailWorld();

const routeLoad = { timeout: 5000 };

const meta = {
	title: "Mail/Daily brief",
	component: AppStory,
	args: { url: "/mail/brief" },
	parameters: {
		layout: "fullscreen",
		msw: { handlers: mailHandlers(world) },
	},
} satisfies Meta<typeof AppStory>;
export default meta;

type Story = StoryObj<typeof meta>;

const phone = { viewport: { value: "mobile", isRotated: false } };

const rows = (canvasElement: HTMLElement): HTMLElement[] =>
	Array.from(canvasElement.querySelectorAll<HTMLElement>("[data-list-row]"));

const ticked = (canvasElement: HTMLElement): number =>
	rows(canvasElement).filter((row) =>
		row.querySelector('[aria-label="Deselect message"]'),
	).length;

const openFilters = async (
	canvasElement: HTMLElement,
	label: "Expand filters" | "Search filters" = "Expand filters",
) => {
	const canvas = within(canvasElement);
	await userEvent.click(await canvas.findByLabelText(label, {}, routeLoad));
};

const pick = async (
	canvasElement: HTMLElement,
	group: "Accounts" | "Categories" | "Attributes",
	name: string,
) => {
	const fieldset = await within(canvasElement).findByLabelText(
		group,
		{},
		routeLoad,
	);
	await userEvent.click(within(fieldset).getByRole("button", { name }));
};

export const Default: Story = {
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		await expect(
			await canvas.findByText("Q3 planning", {}, routeLoad),
		).toBeVisible();
		await expect(
			await canvas.findByText("Autumn sale starts now", {}, routeLoad),
		).toBeVisible();
	},
};

export const OldCategoryRow: Story = {
	tags: ["!dev"],
	parameters: {
		msw: {
			handlers: mailHandlers(
				mailWorld({
					threads: [
						...newsletterBacklog(60).map((row) => ({
							...row,
							category: "personal" as const,
						})),
						...world.threads
							.filter((row) => row.category === "marketing")
							.map((row) => ({ ...row, sentDate: 0 })),
					],
				}),
			),
		},
	},
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		const subject = await canvas.findByText(
			"Autumn sale starts now",
			{},
			routeLoad,
		);
		const row = subject.closest<HTMLElement>("[data-list-row]");
		if (!row) throw new Error("Missing old category row");
		row.focus();
		await waitFor(
			() => expect(row).toHaveAttribute("tabindex", "0"),
			routeLoad,
		);
		await userEvent.keyboard("s");
		// Observe the list mutation before opening its conversation.
		await waitFor(
			() => expect(row.querySelector(".lucide-star")).not.toBeNull(),
			routeLoad,
		);
		await userEvent.click(subject);
		await expect(
			await canvas.findByRole(
				"heading",
				{ name: "Autumn sale starts now" },
				routeLoad,
			),
		).toBeVisible();
		await waitFor(
			() =>
				expect(canvas.getByRole("button", { name: "Star" })).toHaveAttribute(
					"aria-pressed",
					"true",
				),
			routeLoad,
		);
	},
};

export const Phone: Story = {
	globals: phone,
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		await expect(
			await canvas.findByText("Q3 planning", {}, routeLoad),
		).toBeVisible();
	},
};

export const PhoneRowsStayCurrent: Story = {
	tags: ["!dev"],
	globals: phone,
	args: { url: "/mail/brief?q=is%3Astarred" },
	parameters: {
		msw: {
			handlers: mailHandlers(
				mailWorld({
					threads: world.threads
						.filter((row) =>
							["Q3 planning", "Autumn sale starts now"].includes(
								row.subject ?? "",
							),
						)
						.map((row) => ({ ...row, hasStars: true })),
				}),
			),
		},
	},
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		await userEvent.click(
			await canvas.findByText("Q3 planning", {}, routeLoad),
		);
		await canvas.findByRole("heading", { name: "Q3 planning" }, routeLoad);
		const surface = canvasElement.querySelector<HTMLElement>(
			'[style*="touch-action"]',
		);
		if (!surface) throw new Error("Missing phone swipe surface");
		await waitFor(
			() => expect(surface).toHaveStyle({ touchAction: "pan-y pinch-zoom" }),
			routeLoad,
		);
		await userEvent.click(
			await canvas.findByRole("button", { name: "Unstar" }, routeLoad),
		);
		await waitFor(
			() =>
				expect(canvas.getByRole("button", { name: "Star" })).toHaveAttribute(
					"aria-pressed",
					"false",
				),
			routeLoad,
		);
		await waitFor(
			() => expect(surface).toHaveStyle({ touchAction: "auto" }),
			routeLoad,
		);
	},
};

export const CaughtUp: Story = {
	parameters: {
		msw: { handlers: mailHandlers(mailWorld({ threads: [] })) },
	},
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		await expect(
			await canvas.findByText("You're caught up", {}, routeLoad),
		).toBeVisible();
	},
};

export const FilteredToCategory: Story = {
	tags: ["!dev"],
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		await canvas.findByText("Q3 planning", {}, routeLoad);
		await openFilters(canvasElement);
		await pick(canvasElement, "Categories", "Newsletter");
		await waitFor(
			() => expect(canvas.queryByText("Q3 planning")).not.toBeInTheDocument(),
			routeLoad,
		);
		await expect(
			await canvas.findByText("This week in type systems", {}, routeLoad),
		).toBeVisible();
	},
};

export const WorkOnly: Story = {
	tags: ["!dev"],
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		await canvas.findByText("Dinner on Saturday?", {}, routeLoad);
		await openFilters(canvasElement);
		await pick(canvasElement, "Accounts", "alice.tan");
		await waitFor(
			() =>
				expect(
					canvas.queryByText("Dinner on Saturday?"),
				).not.toBeInTheDocument(),
			routeLoad,
		);
		await expect(
			await canvas.findByText("Q3 planning", {}, routeLoad),
		).toBeVisible();
	},
};

export const SelectAllThenNarrow: Story = {
	tags: ["!dev"],
	parameters: {
		msw: {
			handlers: mailHandlers(
				mailWorld({
					threads: [...world.threads, ...newsletterBacklog(14)],
				}),
			),
		},
	},
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		await canvas.findByText("Q3 planning", {}, routeLoad);
		await expect(
			await canvas.findByRole(
				"button",
				{ name: /^Show (all|\d+ more)/ },
				routeLoad,
			),
		).toBeVisible();
		await openFilters(canvasElement);

		const firstRow = rows(canvasElement)[0];
		firstRow?.focus();
		await expect(document.activeElement).toBe(firstRow);
		await userEvent.keyboard("{Meta>}a{/Meta}");
		await waitFor(
			() =>
				expect(
					canvas.getByText(/(loaded selected|messages? selected)$/),
				).toHaveTextContent(
					`All ${rows(canvasElement).length} loaded selected`,
				),
			routeLoad,
		);
		const selectedEverywhere = ticked(canvasElement);

		await expect(selectedEverywhere).toBe(rows(canvasElement).length);

		await pick(canvasElement, "Categories", "Newsletter");
		await expect(
			await canvas.findByText("Issue 1: notes from the field", {}, routeLoad),
		).toBeVisible();
		await waitFor(() => expect(ticked(canvasElement)).toBe(0), routeLoad);
		await expect(
			canvas.queryByText(/(loaded selected|messages? selected)$/),
		).toBeNull();
	},
};

export const ShiftArrowRange: Story = {
	tags: ["!dev"],
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		await canvas.findByText("Q3 planning", {}, routeLoad);
		rows(canvasElement)[0]?.focus();
		await userEvent.keyboard("j");
		await userEvent.keyboard("{Shift>}{ArrowDown}{ArrowDown}{/Shift}");
		await waitFor(
			() => expect(canvas.getByText("2 messages selected")).toBeInTheDocument(),
			routeLoad,
		);
	},
};

export const OpenWithJ: Story = {
	tags: ["!dev"],
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		await canvas.findByText("Q3 planning", {}, routeLoad);
		rows(canvasElement)[0]?.focus();
		await userEvent.keyboard("j");
		await waitFor(
			() =>
				expect(
					canvas.getAllByText(
						"Here is the countersigned copy for your records.",
					),
				).toHaveLength(2),
			routeLoad,
		);
	},
};

export const MultiSelect: Story = {
	tags: ["!dev"],
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		await canvas.findByText("Q3 planning", {}, routeLoad);
		const [first, , third] = rows(canvasElement);
		for (const row of [first, third]) {
			const toggle = row?.querySelector<HTMLElement>(
				'[aria-label="Select message"]',
			);
			if (toggle) await userEvent.click(toggle);
		}
		await expect(
			await canvas.findByText("2 messages selected", {}, routeLoad),
		).toBeVisible();
	},
};

export const MultiSelectPhone: Story = {
	tags: ["!dev"],
	globals: phone,
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		await canvas.findByText("Q3 planning", {}, routeLoad);
		const first = rows(canvasElement)[0];
		if (first) await longPress(first);
		await expect(
			await canvas.findByText("1 message selected", {}, routeLoad),
		).toBeVisible();
	},
};

export const Search: Story = {
	tags: ["!dev"],
	args: { url: "/mail/brief?q=lease" },
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		await expect(
			await canvas.findByText("Signed lease attached", {}, routeLoad),
		).toBeVisible();
		await expect(canvas.queryByText("Dinner on Saturday?")).toBeNull();
	},
};

export const SearchWithChips: Story = {
	tags: ["!dev"],
	args: { url: "/mail/brief?q=your" },
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		await canvas.findByText("Signed lease attached", {}, routeLoad);
		await openFilters(canvasElement);
		await pick(canvasElement, "Attributes", "Unread");
		await waitFor(
			() =>
				expect(canvas.getByLabelText("Search mail")).toHaveValue(
					"your is:unread",
				),
			routeLoad,
		);
	},
};

export const SearchOfChipsOnly: Story = {
	tags: ["!dev"],
	args: { url: "/mail/brief?q=is:unread" },
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		const offer = await canvas.findByRole(
			"button",
			{ name: "Make this a filter" },
			routeLoad,
		);
		await userEvent.click(offer);
		await expect(
			await canvas.findByText(
				/isn't a filter condition/,
				{ selector: "p" },
				routeLoad,
			),
		).toBeVisible();
	},
};

export const SearchHitOutsideTheBrief: Story = {
	tags: ["!dev"],
	args: { url: "/mail/brief?q=outline" },
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		await userEvent.click(
			await canvas.findByText("Conference talk outline", {}, routeLoad),
		);
		await waitFor(
			() =>
				expect(
					canvas.getAllByText("Here is the rough structure for the keynote."),
				).toHaveLength(2),
			routeLoad,
		);
	},
};
