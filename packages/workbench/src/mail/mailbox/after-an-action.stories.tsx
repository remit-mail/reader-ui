import type { Meta, StoryObj } from "@storybook/react-vite";
import { delay, HttpResponse, http } from "msw";
import { applyRequestHandlers } from "msw-storybook-addon";
import { expect, spyOn, userEvent, waitFor, within } from "storybook/test";
import { AppStory } from "@/mocks/story-frame/AppStory";
import { mailHandlers } from "@/mocks/story-frame/mail-handlers";
import { fullNav, mailWorld } from "@/mocks/story-frame/mail-world";
import { longPress } from "@/mocks/story-frame/touch";

const world = mailWorld(fullNav());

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

/** What the app says in a notice. What an open email says about itself is not one. */
const noticesIn = (root: Element) =>
	[root, ...root.querySelectorAll("*")]
		.filter(
			(element) =>
				element.matches(
					"[role='status'], [role='alert'], [aria-label='Notifications']",
				) && !element.closest("[data-testid='conversation-messages']"),
		)
		.flatMap(({ textContent }) => textContent || []);

/** The bars above and below the list. On desktop an email can open beside it. */
const bars = () => {
	const column = rows()[0]?.getBoundingClientRect();
	if (!column) throw new Error("no list on the screen");
	return Array.from(document.querySelectorAll("header, nav, main"))
		.filter((bar) => {
			const { left, right } = bar.getBoundingClientRect();
			return left < column.right && right > column.left;
		})
		.map(top);
};

/** Every notice that comes up from now on, also one that goes again by itself. */
const watchNotices = () => {
	const said: string[] = [];
	const watcher = new MutationObserver((changes) => {
		for (const { addedNodes } of changes)
			for (const node of addedNodes)
				if (node instanceof Element) said.push(...noticesIn(node));
	});
	watcher.observe(document.body, { childList: true, subtree: true });
	return { said, stop: () => watcher.disconnect() };
};

/** Acts on the second row, and holds the screen to what it was. */
const closesOnlyTheGap = async (act: () => Promise<void>) => {
	await page().findAllByText(/unread$/);
	await waitFor(() => expect(rows().length).toBeGreaterThan(2));
	const before = rows().map((row) => ({
		id: row.dataset.messageId,
		top: top(row),
	}));
	const barsBefore = bars();
	const [, gone, next] = before;
	if (!gone || !next) throw new Error("the list is too short");

	const sent = spyOn(window, "fetch");
	const asked = () =>
		sent.mock.calls.map(([request]) =>
			request instanceof Request ? new URL(request.url).pathname : "",
		);
	const notices = watchNotices();
	rows()[1]?.focus();
	await act();
	// The action is done once the counts are read again after its answer.
	await waitFor(() => {
		const action = asked().findIndex((path) =>
			/\/messages\/(move|delete)$/.test(path),
		);
		expect(action).toBeGreaterThan(-1);
		expect(asked().lastIndexOf("/api/sidebar")).toBeGreaterThan(action);
	});
	sent.mockRestore();

	const expected = before
		.filter(({ id }) => id !== gone.id)
		.map(({ id, top }) => ({
			id,
			top: top > gone.top ? top - (next.top - gone.top) : top,
		}));
	await waitFor(() =>
		expect(
			rows().map((row) => ({ id: row.dataset.messageId, top: top(row) })),
		).toEqual(expected),
	);
	await expect(bars()).toEqual(barsBefore);
	notices.stop();
	await expect([...notices.said, ...noticesIn(document.body)]).toEqual([]);
};

const open = async (index = 1) => {
	const row = rows()[index];
	if (!row) throw new Error("the list is empty");
	await userEvent.click(row);
};

const moveOnThePhone = async (folder: string) => {
	await open();
	await press("Move");
	const drawer = await page().findByRole("dialog", { name: /^Move to folder/ });
	await userEvent.click(
		await within(drawer).findByRole("button", { name: folder }),
	);
};

const moveOnDesktop = async (folder: string) => {
	await open();
	await press("Move to mailbox");
	await userEvent.click(
		await page().findByRole("treeitem", { name: new RegExp(folder) }),
	);
	await press(`Move to ${folder}`);
};

export const OnThePhone: Story = {
	globals: { viewport: { value: "mobile", isRotated: false } },
	play: async () => {
		for (const action of ["Trash", "Archive"])
			await closesOnlyTheGap(async () => {
				await open();
				await press(action);
			});
		await closesOnlyTheGap(() => moveOnThePhone("Receipts"));
	},
};

/** The desktop has no Archive button, so mail is archived by a move to Archive. */
export const OnDesktop: Story = {
	globals: { viewport: { value: "desktop", isRotated: false } },
	play: async () => {
		await closesOnlyTheGap(async () => {
			await userEvent.keyboard("#");
		});
		await closesOnlyTheGap(() => moveOnDesktop("Archive"));
		await closesOnlyTheGap(() => moveOnDesktop("Receipts"));
	},
};

const placed = () => ({
	rows: rows().map((row) => ({ id: row.dataset.messageId, top: top(row) })),
	bars: bars(),
});

/** Two deletes fail. The rows come back, and no error moves the page. */
const errorsMoveNothing = async (trash: (index: number) => Promise<void>) => {
	await page().findAllByText(/unread$/);
	await waitFor(() => expect(rows().length).toBeGreaterThan(2));
	const before = placed();
	const staysPut = () => waitFor(() => expect(placed()).toEqual(before));

	await trash(1);
	await page().findByText("Couldn't delete this message");
	await staysPut();
	await trash(2);
	await page().findByText("1 more after this one");
	await staysPut();
	for (const name of ["Dismiss", "Dismiss"]) {
		await press(name);
		await staysPut();
	}
	await expect(page().queryByText("Couldn't delete this message")).toBeNull();
};

const failingDeletes = () =>
	applyRequestHandlers([
		http.post("*/messages/rescan", async () => {
			await delay("infinite");
		}),
		http.post("*/api/messages/delete", () =>
			HttpResponse.json(
				{ message: "The mail server is busy." },
				{ status: 409 },
			),
		),
		...mailHandlers(world),
	]);

export const ErrorsOnThePhone: Story = {
	globals: { viewport: { value: "mobile", isRotated: false } },
	beforeEach: failingDeletes,
	play: () =>
		errorsMoveNothing(async (index) => {
			await open(index);
			await press("Trash");
		}),
};

export const ErrorsOnDesktop: Story = {
	globals: { viewport: { value: "desktop", isRotated: false } },
	beforeEach: failingDeletes,
	play: () =>
		errorsMoveNothing(async (index) => {
			rows()[index]?.focus();
			await userEvent.keyboard("#");
		}),
};

/** The bar and Stop both answer a tap while a check runs, also after an error. */
export const CheckAgainOnThePhone: Story = {
	globals: { viewport: { value: "mobile", isRotated: false } },
	beforeEach: failingDeletes,
	play: async () => {
		const answersATap = async (control: HTMLElement) => {
			const { left, top, width, height } = control.getBoundingClientRect();
			const hit = document.elementFromPoint(left + width / 2, top + height / 2);
			await expect(control.contains(hit)).toBe(true);
		};
		await page().findAllByText(/unread$/);
		await waitFor(() => expect(rows().length).toBeGreaterThan(2));
		await longPress(rows()[1] as HTMLElement);
		await press("More actions");
		await userEvent.click(await page().findByText("Check again"));
		await answersATap(await page().findByRole("button", { name: "Stop" }));
		await press(/^(Clear|Cancel|Exit|Close)/);
		await open(2);
		await press("Trash");
		await page().findByText("Couldn't delete this message");
		await answersATap(page().getByRole("button", { name: "Stop" }));
		const bar = await page().findByRole("navigation", { name: "Main" });
		for (const button of within(bar).getAllByRole("button"))
			await answersATap(button);
	},
};
