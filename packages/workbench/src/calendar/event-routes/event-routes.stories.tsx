import type { Meta, StoryObj } from "@storybook/react-vite";
import { http } from "msw";
import {
	expect,
	fireEvent,
	screen,
	userEvent,
	waitFor,
	within,
} from "storybook/test";
import { AppStory } from "@/mocks/story-frame/AppStory";
import {
	billingSuggestion,
	calendarStoryData,
	STORY_DATE,
	STORY_WEEK,
	staffingTask,
	taskList,
} from "@/mocks/story-frame/calendar-story-fixtures";
import { mailHandlers } from "@/mocks/story-frame/mail-handlers";
import { mailWorld } from "@/mocks/story-frame/mail-world";

const meta = {
	title: "Calendar/Event routes",
	component: AppStory,
	args: { url: `/calendar/day/${STORY_DATE}` },
	parameters: {
		layout: "fullscreen",
		msw: { handlers: mailHandlers(mailWorld(calendarStoryData)) },
	},
	globals: { viewport: { value: "desktop", isRotated: false } },
} satisfies Meta<typeof AppStory>;
export default meta;

type Story = StoryObj<typeof meta>;

export const Open: Story = {
	args: { url: `/calendar/agenda/${STORY_DATE}` },
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		await userEvent.click(
			await canvas.findByRole("button", { name: /^Roadmap review,/ }),
		);
		const popup = await screen.findByRole("dialog", { name: "Roadmap review" });
		await expect(await within(popup).findByText("Room Zuid")).toBeVisible();
	},
};

export const New: Story = {
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		await userEvent.click(
			await canvas.findByRole("button", { name: "New event" }),
		);

		const dialog = await screen.findByRole("dialog", { name: "New event" });
		await waitFor(() => expect(dialog).toBeVisible());
		const quickCreate = within(dialog);
		await expect(
			quickCreate.getByLabelText("Date", { exact: true }),
		).toHaveValue(STORY_DATE);
		const start =
			quickCreate.getByLabelText<HTMLInputElement>("Start time").value;
		await userEvent.type(
			quickCreate.getByRole("textbox", { name: "Title" }),
			"Planning session",
		);
		await userEvent.click(
			quickCreate.getByRole("button", { name: "More options" }),
		);

		const form = await canvas.findByRole("form", { name: "New event" });
		await expect(form).toBeVisible();
		const editor = within(form);
		await expect(editor.getByRole("textbox", { name: "Title" })).toHaveValue(
			"Planning session",
		);
		await expect(editor.getByLabelText("Start time")).toHaveValue(start);
	},
};

const nightTrain = {
	...calendarStoryData.calendarEvents[1],
	calendarObjectId: "ffffffff-ffff-4fff-8fff-ffffffffffff",
	icalUid: "uid-night-train",
	summary: "Night train",
	start: `${STORY_DATE}T23:00:00+02:00`,
	end: `${STORY_DATE}T23:45:00+02:00`,
};
const nightTrainHandlers = mailHandlers(
	mailWorld({
		...calendarStoryData,
		calendarEvents: [...calendarStoryData.calendarEvents, nightTrain],
		calendarResources: [
			{
				...calendarStoryData.calendarResources[0],
				calendarObjectId: nightTrain.calendarObjectId,
				summary: nightTrain.summary,
				dtStart: nightTrain.start,
				dtEnd: nightTrain.end,
			},
		],
	}),
);

/** Holds an answer back until the popup is on screen. */
const afterThePopup = (path: string) =>
	http.get(path, async () => {
		await screen.findByRole("dialog", {}, { timeout: 10_000 });
		return undefined;
	});

const besideItsBlock =
	(title: string): Story["play"] =>
	async ({ canvasElement }) => {
		await waitFor(
			() => {
				const popup = screen
					.getByRole("dialog", { name: title })
					.getBoundingClientRect();
				const block = within(canvasElement)
					.getByRole("button", { name: new RegExp(title) })
					.getBoundingClientRect();
				expect(block.bottom).toBeLessThanOrEqual(window.innerHeight);
			},
			{ timeout: 10_000 },
		);
	};

/** An event opened from its address: scrolled into view, its popup beside it. */
export const Linked: Story = {
	args: { url: `${STORY_WEEK}/${nightTrain.calendarObjectId}` },
	parameters: { msw: { handlers: nightTrainHandlers } },
	play: besideItsBlock("Night train"),
};

/** The agenda is drawn once the free time answers, after the popup. */
export const LinkedInAgenda: Story = {
	args: {
		url: `/calendar/agenda/${STORY_DATE}/${nightTrain.calendarObjectId}`,
	},
	parameters: {
		msw: {
			handlers: [
				afterThePopup("/api/calendar-free-busy"),
				...nightTrainHandlers,
			],
		},
	},
	play: besideItsBlock("Night train"),
};

export const LinkedInAgendaOnPhone: Story = {
	...LinkedInAgenda,
	globals: { viewport: { value: "mobile", isRotated: false } },
};

/** The card follows its range within two frames. */
const cardPlaced = () =>
	new Promise((placed) =>
		requestAnimationFrame(() => requestAnimationFrame(placed)),
	);

/** A time typed below the fold brings its range, and the card beside it, into view. */
export const LateEventTyped: Story = {
	name: "Late event typed",
	tags: ["!dev"],
	args: { url: STORY_WEEK },
	play: async ({ canvasElement }) => {
		await userEvent.click(
			await within(canvasElement).findByRole("button", { name: "New event" }),
		);
		const card = within(
			await screen.findByRole("dialog", { name: "New event" }),
		);
		const start = card.getByLabelText("Start time");
		const typeStart = async (value: string) => {
			await fireEvent.change(start, { target: { value } });
			await cardPlaced();
		};
		// A new event starts at the hour it is now, which may be late already.
		await typeStart("09:00");
		await typeStart("22:30");
		await expect(start).toHaveValue("22:30");
		const save = card
			.getByRole("button", { name: "Save" })
			.getBoundingClientRect();
		await expect(save.top).toBeGreaterThanOrEqual(0);
		await expect(save.bottom).toBeLessThanOrEqual(window.innerHeight);
	},
};

/** The calendar closes its card on an Escape pressed inside it. */
export const EscapeClosesCard: Story = {
	args: { url: `/calendar/week/${STORY_DATE}` },
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		const grid = await canvas.findByRole("application", {
			name: "Time grid",
		});
		await userEvent.click((await screen.findAllByText("Roadmap review"))[0]);
		const card = await screen.findByRole("dialog", { name: "Roadmap review" });
		within(card).getByRole("button", { name: "Close" }).focus();
		await userEvent.keyboard("{Escape}");
		await waitFor(() => expect(card).not.toBeInTheDocument());

		grid.focus();
		await userEvent.keyboard("{Enter}");
		const draft = await screen.findByRole("dialog", { name: "New event" });
		await userEvent.type(
			within(draft).getByRole("textbox", { name: "Title" }),
			"Planning session",
		);
		await userEvent.keyboard("{Escape}");
		await waitFor(() => expect(draft).not.toBeInTheDocument());
	},
};

export const Edit: Story = {
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		await userEvent.click(
			await canvas.findByRole("button", { name: /^Roadmap review,/ }),
		);
		const popup = within(
			await screen.findByRole("dialog", { name: "Roadmap review" }),
		);
		await userEvent.click(await popup.findByRole("button", { name: "Edit" }));

		const form = await canvas.findByRole("form", { name: "Edit event" });
		await expect(form).toBeVisible();
		const editor = within(form);
		await expect(editor.getByRole("textbox", { name: "Title" })).toHaveValue(
			"Roadmap review",
		);
		await expect(
			editor.getByRole("textbox", { name: "Description" }),
		).toHaveValue("Bring the staffing numbers.");
		await expect(
			editor.getByRole("combobox", { name: "Calendar" }),
		).toBeDisabled();
	},
};

export const RecurrenceEdit: Story = {
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		await userEvent.click(
			await canvas.findByRole("button", { name: /^Standup,/ }),
		);
		const popup = within(
			await screen.findByRole("dialog", { name: "Standup" }),
		);
		const guests = within(await popup.findByRole("region", { name: "Guests" }));
		await waitFor(() => expect(guests.getByText("Sam")).toBeVisible());
		await expect(guests.getByText("Alice")).toBeVisible();
		const reply = within(await popup.findByRole("group", { name: "Going?" }));
		await userEvent.click(reply.getByRole("button", { name: "Maybe" }));
		await expect(
			await popup.findByRole("button", { name: /^This event/ }),
		).toBeVisible();
		await expect(
			popup.getByRole("button", { name: /^The whole series/ }),
		).toBeVisible();
		await expect(
			popup.queryByRole("button", { name: /^This and everything after/ }),
		).toBeNull();
		await userEvent.click(popup.getByRole("button", { name: "Cancel" }));
		await userEvent.click(popup.getByRole("button", { name: "Edit" }));

		const form = await canvas.findByRole("form", { name: "Edit event" });
		await expect(form).toBeVisible();
		const editor = within(form);
		await expect(editor.getByRole("textbox", { name: "Title" })).toHaveValue(
			"Standup",
		);
		await userEvent.click(editor.getByRole("button", { name: "Save" }));
		await expect(
			await editor.findByRole("button", { name: /^This event/ }),
		).toBeVisible();
		await expect(
			editor.getByRole("button", { name: /^This and everything after/ }),
		).toBeVisible();
		await expect(
			editor.getByRole("button", { name: /^The whole series/ }),
		).toBeVisible();
	},
};

export const Task: Story = {
	args: { url: `${STORY_WEEK}/task/${staffingTask.calendarTaskId}` },
	parameters: {
		msw: {
			handlers: mailHandlers(
				mailWorld({
					...calendarStoryData,
					calendars: [...calendarStoryData.calendars, taskList],
					calendarTasks: [staffingTask],
				}),
			),
		},
	},
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		const popup = await screen.findByRole("dialog", {
			name: "Send staffing numbers",
		});
		await waitFor(() => expect(popup).toBeVisible());
		await expect(within(popup).getByText("Northwind tasks")).toBeVisible();
		await expect(
			within(popup).getByText(
				"Share the updated headcount with the roadmap team.",
			),
		).toBeVisible();
		await expect(
			await canvas.findByRole("button", {
				name: /^Task: Send staffing numbers/,
			}),
		).toBeVisible();
	},
};

export const Suggestion: Story = {
	args: { url: `${STORY_WEEK}/suggestion/${billingSuggestion.suggestionId}` },
	parameters: {
		msw: {
			handlers: mailHandlers(
				mailWorld({
					...calendarStoryData,
					calendarSuggestions: [billingSuggestion],
				}),
			),
		},
	},
	play: async ({ canvasElement }) => {
		const form = await within(canvasElement).findByRole("form", {
			name: "Add from mail",
		});
		await expect(form).toBeVisible();
		const editor = within(form);
		await expect(editor.getByRole("textbox", { name: "Title" })).toHaveValue(
			"Billing migration kickoff",
		);
		await expect(editor.getByRole("textbox", { name: "Location" })).toHaveValue(
			"Room Noord",
		);
		await expect(editor.getByLabelText("Date", { exact: true })).toHaveValue(
			"2026-06-11",
		);
	},
};
