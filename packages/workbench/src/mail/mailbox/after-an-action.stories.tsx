import type { Meta, StoryObj } from "@storybook/react-vite";
import { applyRequestHandlers } from "msw-storybook-addon";
import { expect, spyOn, userEvent, waitFor, within } from "storybook/test";
import { AppStory } from "@/mocks/story-frame/AppStory";
import { mailHandlers } from "@/mocks/story-frame/mail-handlers";
import { mailWorld } from "@/mocks/story-frame/mail-world";

const world = mailWorld();

/** What a delete, an archive and a move leave on the screen: the list, one row shorter. */
const meta = {
	title: "Mail/After an action",
	component: AppStory,
	args: { url: "/mail/inbox" },
	parameters: { layout: "fullscreen" },
	// Built for each play, because it remembers what the last one moved.
	beforeEach: () =>
		applyRequestHandlers(mailHandlers(world, { remembersMoves: true })),
} satisfies Meta<typeof AppStory>;
export default meta;

type Story = StoryObj<typeof meta>;

const page = () => within(document.body);
const press = async (name: string | RegExp) =>
	userEvent.click(await page().findByRole("button", { name }));

const rows = () =>
	Array.from(document.querySelectorAll<HTMLElement>("[data-list-row]"));
const top = (element: Element) => element.getBoundingClientRect().top;

/**
 * Where each row stands, and in the list's column where each bar stands and every
 * word outside the rows. The next email may open beside it.
 */
const screen = () => {
	const [first] = rows();
	if (!first) throw new Error("no list on the screen");
	const column = first.getBoundingClientRect();
	const inColumn = (element: Element) => {
		const { left, right } = element.getBoundingClientRect();
		return left < column.right && right > column.left;
	};
	const words = new Set<string>();
	const texts = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
	while (texts.nextNode()) {
		const parent = texts.currentNode.parentElement;
		const said = texts.currentNode.textContent?.replace(/\d+/g, "").trim();
		if (said && parent?.checkVisibility() && inColumn(parent))
			if (!parent.closest("[data-list-row]")) words.add(said);
	}
	return {
		rows: rows().map((row) => ({ id: row.dataset.messageId, top: top(row) })),
		bars: Array.from(document.querySelectorAll("header, nav, main"))
			.filter(inColumn)
			.map(top),
		words,
	};
};

/** Acts on the second row, and holds the screen to what it was. */
const closesOnlyTheGap = async (act: () => Promise<void>) => {
	await page().findAllByText(/unread$/);
	await waitFor(() => expect(rows().length).toBeGreaterThan(2));
	const before = screen();
	const [, gone, next] = before.rows;
	const row = rows()[1];
	if (!gone || !next || !row) throw new Error("the list is too short");

	const sent = spyOn(window, "fetch");
	const answers = () =>
		sent.mock.calls.flatMap(([request], call) =>
			request instanceof Request &&
			/\/messages\/(move|delete)$/.test(request.url)
				? [sent.mock.results[call]?.value]
				: [],
		);
	row.focus();
	await act();
	await waitFor(() => expect(answers()).toHaveLength(1));
	await Promise.all(answers());
	sent.mockRestore();

	const expected = before.rows
		.filter(({ id }) => id !== gone.id)
		.map(({ id, top }) => ({
			id,
			top: top > gone.top ? top - (next.top - gone.top) : top,
		}));
	await waitFor(() => expect(screen().rows).toEqual(expected));
	// Long enough for a notice to come up.
	await new Promise((resolve) => setTimeout(resolve, 300));
	const after = screen();
	await expect(after.rows).toEqual(expected);
	await expect(after.bars).toEqual(before.bars);
	await expect(
		[...after.words].filter((said) => !before.words.has(said)),
	).toEqual([]);
};

const open = async () => {
	const row = rows()[1];
	if (!row) throw new Error("the list is empty");
	await userEvent.click(row);
};

export const OnThePhone: Story = {
	globals: { viewport: { value: "mobile", isRotated: false } },
	play: async () => {
		for (const action of ["Trash", "Archive"])
			await closesOnlyTheGap(async () => {
				await open();
				await press(action);
			});
		await closesOnlyTheGap(async () => {
			await open();
			await press("Move");
			const drawer = await page().findByRole("dialog", {
				name: /^Move to folder/,
			});
			await userEvent.click(
				within(drawer).getByRole("button", { name: "Archive" }),
			);
		});
	},
};

export const OnDesktop: Story = {
	globals: { viewport: { value: "desktop", isRotated: false } },
	play: async () => {
		await closesOnlyTheGap(async () => {
			await userEvent.keyboard("#");
		});
		await closesOnlyTheGap(async () => {
			await open();
			await press("Move to mailbox");
			await userEvent.click(
				await page().findByRole("treeitem", { name: /Archive/ }),
			);
			await press("Move to Archive");
		});
	},
};
