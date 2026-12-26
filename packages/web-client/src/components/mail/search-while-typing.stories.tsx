import type { Meta, StoryObj } from "@storybook/react-vite";
import { http } from "msw";
import { expect, userEvent, waitFor, within } from "storybook/test";
import { AppStory } from "../../mocks/story-frame/AppStory";
import { mailHandlers } from "../../mocks/story-frame/mail-handlers";
import {
	mailboxIdFor,
	mailWorld,
	PERSONAL,
	WORK,
} from "../../mocks/story-frame/mail-world";

const phone = { viewport: { value: "mobile", isRotated: false } };
const desktop = { viewport: { value: "desktop", isRotated: false } };
const routeLoad = { timeout: 5000 };
const folder = `/mail/${mailboxIdFor(WORK, "Inbox")}`;

/** From `hold` until `answer`, no search gets its answer. */
let answer = () => {};
let answered = Promise.resolve();
const hold = () => {
	answered = new Promise((resolve) => {
		answer = resolve;
	});
};
// It answers nothing itself, so the handler below does once this is done.
const heldSearch = ({ request }: { request: Request }) =>
	new URL(request.url).searchParams.has("query") ? answered : undefined;

/**
 * What a list shows between two answers. A letter more or less keeps the emails
 * it has, faded, under "Searching…". Another word clears them.
 */
const meta = {
	title: "Playground/Shipped/Mail/Search while typing",
	component: AppStory,
	args: { url: "/mail/inbox" },
	beforeEach: () => {
		answered = Promise.resolve();
	},
	parameters: {
		layout: "fullscreen",
		msw: {
			handlers: [
				http.get("/api/threads", heldSearch),
				http.get("/api/mailboxes/:mailboxId/threads/search", heldSearch),
				...mailHandlers(mailWorld()),
			],
		},
	},
	globals: phone,
} satisfies Meta<typeof AppStory>;
export default meta;

type Story = StoryObj<typeof meta>;

const page = () => within(document.body);
const field = () => page().getByLabelText("Search mail");
const shown = () => document.body.textContent ?? "";
const kept = () => document.querySelector('[aria-busy="true"]')?.textContent;

const answersTo = (...subjects: string[]) =>
	waitFor(async () => {
		await expect(page().queryByText("Searching…")).toBeNull();
		for (const subject of subjects) await expect(shown()).toContain(subject);
	}, routeLoad);

/** Searches with an answer for `first`, and leaves the search for `then` open. */
const searchThenType = async (first: string, then: string, sees: string) => {
	await page().findByText("Q3 planning", {}, routeLoad);
	if (!page().queryByLabelText("Search mail"))
		await userEvent.click(page().getByRole("button", { name: "Search" }));
	await userEvent.type(field(), first);
	await answersTo(sees);
	hold();
	await userEvent.type(field(), then);
};

const letterAdded = async () => {
	await searchThenType("in", "voice", "Q3 planning");
	await expect(kept()).toContain("Q3 planning");
	await expect(kept()).toContain("Invoice #1042");
	await expect(page().getByText("Searching…")).toBeInTheDocument();
};

const wordReplaced = async () => {
	await searchThenType("planning", "{Control>}a{/Control}invoice", "Q3");
	await expect(shown()).not.toContain("Q3 planning");
	await expect(page().getByLabelText("Loading messages")).toBeVisible();
	await expect(page().getByText("Searching…")).toBeInTheDocument();
};

/** Faded, and still there to open. */
export const LetterAdded: Story = { play: letterAdded };

export const WordReplaced: Story = { play: wordReplaced };

/** The sentence keeps the text that was searched. */
export const NothingFoundSoFar: Story = {
	play: async () => {
		await searchThenType("plannings", "x", "No matches");
		await expect(kept()).toContain("No matches for “plannings”");
	},
};

/** The heading above the emails keeps the text they were found for. */
export const LetterAddedInAFolder: Story = {
	args: { url: folder },
	globals: desktop,
	play: async () => {
		await letterAdded();
		await expect(kept()).toContain("for “in”");
	},
};

const thenAnswers: Story["play"] = async () => {
	answer();
	await answersTo("Invoice #1042");
	await expect(shown()).not.toContain("Q3 planning");
	await expect(kept()).toBeUndefined();
};

export const LetterAddedAnswers: Story = {
	tags: ["!dev"],
	play: async (context) => {
		await letterAdded();
		await thenAnswers(context);
	},
};

export const WordReplacedInAFolder: Story = {
	tags: ["!dev"],
	args: { url: folder },
	play: async (context) => {
		await wordReplaced();
		await thenAnswers(context);
	},
};

export const LetterAddedOnADesktop: Story = {
	tags: ["!dev"],
	globals: desktop,
	play: letterAdded,
};

export const WordReplacedOnADesktop: Story = {
	tags: ["!dev"],
	args: { url: folder },
	globals: desktop,
	play: wordReplaced,
};

/** The drafts written in remit are here already, so they don't wait for the answer. */
export const WordReplacedInDrafts: Story = {
	tags: ["!dev"],
	args: { url: `/mail/${mailboxIdFor(PERSONAL, "Drafts")}` },
	globals: desktop,
	play: async () => {
		await page().findByText("Re: Conference talk outline", {}, routeLoad);
		await userEvent.type(field(), "talk");
		await answersTo("Re: Conference talk outline");
		await expect(shown()).not.toContain("Re: Q3 planning");
		hold();
		await userEvent.type(field(), "{Control>}a{/Control}planning");
		await expect(shown()).not.toContain("Re: Conference talk outline");
		await expect(page().getByLabelText("Loading messages")).toBeVisible();
		await expect(page().getByText("Re: Q3 planning")).toBeVisible();
	},
};

/** A letter goes from a search that found nothing, and nothing is claimed until the answer. */
export const LetterRemovedInDrafts: Story = {
	tags: ["!dev"],
	args: { url: `/mail/${mailboxIdFor(PERSONAL, "Drafts")}` },
	play: async () => {
		await page().findByText("Re: Conference talk outline", {}, routeLoad);
		await userEvent.click(page().getByRole("button", { name: "Search" }));
		// In one go, so the search for "talk" has no answer yet.
		await userEvent.paste("talkx");
		await page().findByText("No drafts match your search", {}, routeLoad);
		hold();
		await userEvent.type(field(), "{Backspace}");
		await expect(field()).toHaveValue("talk");
		await expect(page().getByLabelText("Loading messages")).toBeVisible();
		await expect(shown()).not.toContain("No drafts match your search");
		answer();
		await expect(
			await page().findByText("Re: Conference talk outline", {}, routeLoad),
		).toBeVisible();
	},
};
