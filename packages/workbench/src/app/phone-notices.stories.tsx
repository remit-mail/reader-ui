import type { Meta, StoryObj } from "@storybook/react-vite";
import { type HttpHandler, HttpResponse, http } from "msw";
import { expect, userEvent, waitFor, within } from "storybook/test";
import { AppStory } from "@/mocks/story-frame/AppStory";
import {
	composeWorld,
	INBOX,
	messageUrl,
} from "@/mocks/story-frame/compose-world";
import {
	type MailHandlerOptions,
	mailHandlers,
} from "@/mocks/story-frame/mail-handlers";
import { fullNav } from "@/mocks/story-frame/mail-world";
import { longPress } from "@/mocks/story-frame/touch";

/**
 * Where a notice sits on each kind of phone screen: right above what stands at
 * the foot, in room that what scrolls gives up. It covers no button or field, and
 * none of them moves.
 */
const meta = {
	title: "App/Notices on a phone",
	component: AppStory,
	args: { url: `/mail/${INBOX}` },
	parameters: { layout: "fullscreen" },
	globals: { viewport: { value: "mobile", isRotated: false } },
} satisfies Meta<typeof AppStory>;
export default meta;

type Story = StoryObj<typeof meta>;

const narrow = { viewport: { value: "mobileNarrow", isRotated: false } };

const page = () => within(document.body);
const press = async (name: string | RegExp) =>
	userEvent.click(await page().findByRole("button", { name }));

const answering = (
	options: MailHandlerOptions = {},
	...first: HttpHandler[]
) => ({
	msw: { handlers: [...first, ...mailHandlers(composeWorld(), options)] },
});

const refused = () =>
	HttpResponse.json({ message: "The mail server is busy." }, { status: 409 });

const CONTROLS =
	"a[href], button, input, textarea, [contenteditable='true'], [role='option'], [role='checkbox']";

const noticed = () =>
	document.querySelector<HTMLElement>("[aria-label='Notifications']");

/** What a person can press or type in on the top layer, outside the notice. */
const controls = () =>
	Array.from(document.querySelectorAll<HTMLElement>(CONTROLS)).filter(
		(control) =>
			!noticed()?.contains(control) &&
			control.getClientRects().length > 0 &&
			!control.closest("[inert], [aria-hidden='true']"),
	);

const places = () =>
	new Map(
		controls().map((control) => {
			const { left, top } = control.getBoundingClientRect();
			return [control, `${Math.round(left)}, ${Math.round(top)}`];
		}),
	);

/** The part of the control that its scrollers leave in view. */
const inView = (control: HTMLElement) => {
	const { left, top, right, bottom } = control.getBoundingClientRect();
	const seen = { left, top, right, bottom };
	for (let box = control.parentElement; box; box = box.parentElement) {
		if (getComputedStyle(box).overflowY === "visible") continue;
		const edge = box.getBoundingClientRect();
		seen.top = Math.max(seen.top, edge.top);
		seen.bottom = Math.min(seen.bottom, edge.bottom);
	}
	return seen;
};

const visibleHeight = () => window.visualViewport?.height ?? window.innerHeight;

/** Whether the notice is what a finger meets there. */
const isNoticeAt = (x: number, y: number) =>
	noticed()?.contains(document.elementFromPoint(x, y)) ?? false;

const coveredByNotice = () =>
	controls().filter((control) => {
		const { left, top, right, bottom } = inView(control);
		return (
			bottom - top > 1 && isNoticeAt((left + right) / 2, (top + bottom) / 2)
		);
	});

/** The notice is in view and lies over no control, and every control stayed put. */
const coversAndMovesNothing = async (
	title: string | RegExp,
	before: Map<HTMLElement, string>,
) => {
	await waitFor(async () => {
		// Found again each time: it moves along when what lies on top closes.
		const text = page().getByText(title);
		const { left, top } = text.getBoundingClientRect();
		await expect(isNoticeAt(left + 4, top + 4)).toBe(true);
		const card = text.closest("[data-slot='alert']")?.getBoundingClientRect();
		await expect(card?.bottom).toBeLessThanOrEqual(visibleHeight());
		await expect(coveredByNotice()).toEqual([]);
		const after = places();
		await expect(
			[...before].filter(
				([control, place]) =>
					after.has(control) && after.get(control) !== place,
			),
		).toEqual([]);
		// Roles leave out what a screen reader can't reach behind an open message.
		await expect([
			...page().queryAllByRole("alert"),
			...page().queryAllByRole("status"),
		]).toContain(text.closest("[role]"));
	});
};

const labelRefused = {
	msw: {
		handlers: [
			http.post("/api/messages/labels", refused),
			...mailHandlers({ ...composeWorld(), labels: fullNav().labels }),
		],
	},
};

const labelTicked = async () => {
	await longPress(await page().findByRole("option", { name: /Lunch/ }));
	const before = places();
	await press("More actions");
	await userEvent.click(
		await page().findByRole("menuitem", { name: /Apply label/ }),
	);
	await userEvent.click(await page().findByRole("menuitem", { name: "To do" }));
	await coversAndMovesNothing(/^Couldn't label/, before);
};

/** Labelling ticked mail fails. The bar that acts on it stays free. */
export const SelectionBar: Story = {
	parameters: labelRefused,
	play: async () => {
		await labelTicked();
		await expect(
			page().getByRole("button", { name: "Move selected messages to Trash" }),
		).toBeVisible();
	},
};

export const SelectionBarNarrow: Story = {
	...SelectionBar,
	globals: narrow,
};

/** The notice goes above the bar of the email. */
export const OpenEmail: Story = {
	args: { url: messageUrl("lunch") },
	parameters: answering(
		{},
		http.patch("/api/messages/:messageId/flags", refused),
	),
	play: async () => {
		await press("More");
		const star = await page().findByRole("button", { name: /^Star/ });
		const before = places();
		await userEvent.click(star);
		await coversAndMovesNothing("Couldn't star message", before);
	},
};

const sendDraft = async () => {
	await page().findByRole("button", { name: "Remove ada@acme.example" });
	await page().findByTestId("compose-body");
	const before = places();
	await press("Send");
	await coversAndMovesNothing("Couldn't send message", before);
	await expect(page().getByRole("button", { name: "Close" })).toBeVisible();
};

/** Close and Send stay free, and a screen reader hears it inside the open message. */
export const Composer: Story = {
	args: { url: `/mail/${INBOX}/compose/out-misspelt` },
	parameters: answering({ send: "unanswered" }),
	play: sendDraft,
};

export const ComposerNarrow: Story = { ...Composer, globals: narrow };

/** The Send row stands halfway up the page, so the notice goes to its foot. */
export const ShortReply: Story = {
	args: { url: `${messageUrl("lunch")}/reply` },
	parameters: answering({ send: "unanswered" }),
	play: async () => {
		await page().findByRole("button", { name: "Remove ada@acme.example" });
		await page().findByText("Ada Fennimore wrote:");
		await page().findByTestId("compose-body");
		const before = places();
		await press("Send");
		await coversAndMovesNothing("Couldn't send message", before);
	},
};

const caretBottom = () =>
	window.getSelection()?.getRangeAt(0).getClientRects()[0]?.bottom ?? 0;

/** A phone's keyboard lies over the foot of the page. */
const withKeyboard = () => {
	const viewport = window.visualViewport;
	if (!viewport) return;
	Object.defineProperty(viewport, "height", {
		configurable: true,
		get: () => window.innerHeight - 320,
	});
	return () => {
		Reflect.deleteProperty(viewport, "height");
		viewport.dispatchEvent(new Event("resize"));
	};
};

/** The notice ends above the keyboard, and the line that is written stays in view. */
export const WhileTyping: Story = {
	args: { url: `/mail/${INBOX}/compose/out-long-reply` },
	parameters: answering({ draftSave: "refused" }),
	beforeEach: withKeyboard,
	play: async () => {
		const point = await page().findByText(/^Point 4\./);
		await userEvent.click(point);
		const line = document.createRange();
		line.selectNodeContents(point);
		line.collapse(false);
		window.getSelection()?.removeAllRanges();
		window.getSelection()?.addRange(line);
		await userEvent.keyboard(" Yes.");
		const title = await page().findByText("Couldn't save draft");
		await waitFor(async () => {
			const notice = title
				.closest("[data-slot='alert']")
				?.getBoundingClientRect();
			await expect(notice?.bottom).toBeLessThanOrEqual(visibleHeight());
			await expect(caretBottom()).toBeGreaterThan(0);
			await expect(caretBottom()).toBeLessThanOrEqual(notice?.top ?? 0);
		});
	},
};

export const WhileTypingNarrow: Story = { ...WhileTyping, globals: narrow };

/** Discard sinks back to where the cross was, and a second tap must not reach it. */
export const SecondTapOnTheCross: Story = {
	args: { url: `${messageUrl("lunch")}/reply` },
	globals: narrow,
	parameters: answering({ draftSave: "refused" }),
	beforeEach: withKeyboard,
	play: async () => {
		await userEvent.type(await page().findByTestId("compose-body"), "Yes.");
		await page().findByText("Couldn't save draft");
		const cross = await page().findByRole("button", { name: "Dismiss" });
		const { left, top, width, height } = cross.getBoundingClientRect();
		await userEvent.click(cross);
		await expect(
			document
				.elementFromPoint(left + width / 2, top + height / 2)
				?.closest("button"),
		).toBeNull();
	},
};

/** The notice is still there when a wizard opens. Exit and Delete stay free. */
export const DeleteWizard: Story = {
	parameters: labelRefused,
	play: async () => {
		await labelTicked();
		await press("Move selected messages to Trash");
		await page().findByRole("button", { name: "Exit" });
		const title = await page().findByText(/^Couldn't label/);
		await waitFor(() => expect(title).toBeVisible());
		await expect(coveredByNotice()).toEqual([]);
	},
};
