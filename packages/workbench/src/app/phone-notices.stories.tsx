import type { Meta, StoryObj } from "@storybook/react-vite";
import { type HttpHandler, HttpResponse, http } from "msw";
import { expect, userEvent, waitFor, within } from "storybook/test";
import { AppStory } from "@/mocks/story-frame/AppStory";
import {
	calendarStoryData,
	STORY_DATE,
} from "@/mocks/story-frame/calendar-story-fixtures";
import {
	composeWorld,
	INBOX,
	messageUrl,
} from "@/mocks/story-frame/compose-world";
import {
	type MailHandlerOptions,
	mailHandlers,
} from "@/mocks/story-frame/mail-handlers";
import { mailWorld } from "@/mocks/story-frame/mail-world";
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

/** What a person can press or type in, outside the notice. */
const controls = () =>
	Array.from(document.querySelectorAll<HTMLElement>(CONTROLS)).filter(
		(control) =>
			!noticed()?.contains(control) &&
			control.getClientRects().length > 0 &&
			!control.closest("[inert]"),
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

/** The notice is in view and lies over no control, and every control stayed put. */
const coversAndMovesNothing = async (
	title: string,
	before: Map<HTMLElement, string>,
) => {
	// By its role, so a screen reader hears it in what lies on top.
	const text = await page().findByText(title);
	await waitFor(async () => {
		const notice = noticed()?.getBoundingClientRect();
		if (!notice) throw new Error("no notice on the screen");
		await expect(notice.top).toBeGreaterThanOrEqual(0);
		const card = text.closest("[data-slot='alert']")?.getBoundingClientRect();
		await expect(card?.bottom).toBeLessThanOrEqual(visibleHeight());
		await expect(
			noticed()?.contains(
				document.elementFromPoint(
					text.getBoundingClientRect().left + 4,
					text.getBoundingClientRect().top + 4,
				),
			),
		).toBe(true);

		const covered = controls().filter((control) => {
			const { left, top, right, bottom } = inView(control);
			return (
				bottom - top > 1 &&
				right - left > 1 &&
				noticed()?.contains(
					document.elementFromPoint((left + right) / 2, (top + bottom) / 2),
				)
			);
		});
		await expect(covered).toEqual([]);
		const after = places();
		const moved = [...before].filter(
			([control, place]) => after.has(control) && after.get(control) !== place,
		);
		await expect(moved).toEqual([]);
	});
	await expect(page().getAllByRole(/^(alert|status)$/)).toContain(
		text.closest("[role]"),
	);
};
