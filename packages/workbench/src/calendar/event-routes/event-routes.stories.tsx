import { clockAt } from "@remit/test-dom/clock";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { HttpResponse, http } from "msw";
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
/** An hour each, so the night train is below the fold in the agenda too. */
const earlierTrains = Array.from({ length: 22 }, (_, index) => {
	const hour = String(index).padStart(2, "0");
	return {
		...nightTrain,
		calendarObjectId: `ffffffff-ffff-4fff-8fff-0000000000${hour}`,
		icalUid: `uid-train-${hour}`,
		summary: `Train of ${hour}`,
		start: `${STORY_DATE}T${hour}:00:00+02:00`,
		end: `${STORY_DATE}T${hour}:45:00+02:00`,
	};
});
const trainHandlers = mailHandlers(
	mailWorld({
		...calendarStoryData,
		calendarEvents: [...earlierTrains, nightTrain],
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

/** The block is in view, with the popup beside it. */
const expectBeside = (popup: HTMLElement, block: () => HTMLElement) =>
	waitFor(() => {
		const drawn = block();
		const body = drawn.closest("[data-calendar-body]");
		if (!body) throw new Error("the block is drawn outside the calendar");
		const at = drawn.getBoundingClientRect();
		const fold = body.getBoundingClientRect();
		const card = popup.getBoundingClientRect();
		expect(at.top).toBeGreaterThanOrEqual(fold.top);
		expect(at.bottom).toBeLessThanOrEqual(fold.bottom + 1);
		expect(card.top - at.bottom).toBeLessThan(10);
		expect(at.top - card.bottom).toBeLessThan(10);
		expect(card.left - at.right).toBeLessThan(10);
		expect(at.left - card.right).toBeLessThan(10);
	});

const besideItsBlock =
	(title: string): Story["play"] =>
	async ({ canvasElement }) => {
		const popup = await screen.findByRole("dialog", { name: title });
		await expectBeside(popup, () =>
			within(canvasElement).getByRole("button", { name: new RegExp(title) }),
		);
	};

/** An event opened from its address is in view, with its popup beside it. */
export const Linked: Story = {
	args: { url: `${STORY_WEEK}/${nightTrain.calendarObjectId}` },
	parameters: { msw: { handlers: trainHandlers } },
	play: besideItsBlock(nightTrain.summary),
};

export const LinkedOnPhone: Story = {
	...Linked,
	name: "Linked on a phone",
	globals: { viewport: { value: "mobile", isRotated: false } },
};

/** The agenda is drawn once the free time answers, after the popup. */
export const LinkedInAgenda: Story = {
	name: "Linked in the agenda",
	args: {
		url: `/calendar/agenda/${STORY_DATE}/${nightTrain.calendarObjectId}`,
	},
	parameters: {
		msw: {
			handlers: [afterThePopup("/api/calendar-free-busy"), ...trainHandlers],
		},
	},
	play: besideItsBlock(nightTrain.summary),
};

export const LinkedInAgendaOnPhone: Story = {
	...LinkedInAgenda,
	name: "Linked in the agenda on a phone",
	globals: { viewport: { value: "mobile", isRotated: false } },
};

/** Times typed below the fold bring the range, and the card beside it, into view. */
export const LateEventTyped: Story = {
	name: "Late event typed",
	tags: ["!dev"],
	args: { url: STORY_WEEK },
	beforeEach: clockAt(`${STORY_DATE}T09:00:00+02:00`),
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		await userEvent.click(
			await canvas.findByRole("button", { name: "New event" }),
		);
		const dialog = await screen.findByRole("dialog", { name: "New event" });
		const card = within(dialog);
		await fireEvent.change(card.getByLabelText("Start time"), {
			target: { value: "22:30" },
		});
		await fireEvent.change(card.getByLabelText("End time"), {
			target: { value: "23:15" },
		});
		await expectBeside(dialog, () =>
			canvas.getByRole("button", { name: / 22:30 - 23:15/ }),
		);
		const save = card
			.getByRole("button", { name: "Save" })
			.getBoundingClientRect();
		await expect(save.top).toBeGreaterThanOrEqual(0);
		await expect(save.bottom).toBeLessThanOrEqual(window.innerHeight);
	},
};

/** The week answers once the times are typed, so the card is on screen before the grid. */
export const LateEventTypedFirst: Story = {
	...LateEventTyped,
	name: "Late event typed before the week is drawn",
	parameters: {
		msw: {
			handlers: [
				http.get("/api/calendar-events", async () => {
					await screen.findByDisplayValue("23:15", {}, { timeout: 10_000 });
					return undefined;
				}),
				...mailHandlers(mailWorld(calendarStoryData)),
			],
		},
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
		await expect(
			canvas.getByRole("button", { name: /^Roadmap review,/ }),
		).toHaveFocus();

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

/** The month shows the event being edited once, without a block for the form. */
export const EditInMonth: Story = {
	name: "Edit in the month",
	tags: ["!dev"],
	args: { url: `/calendar/month/${STORY_DATE}` },
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		await userEvent.click(
			await canvas.findByRole("button", { name: /^Roadmap review,/ }),
		);
		const popup = within(
			await screen.findByRole("dialog", { name: "Roadmap review" }),
		);
		await userEvent.click(await popup.findByRole("button", { name: "Edit" }));
		await canvas.findByRole("form", { name: "Edit event" });
		await expect(
			canvas.getByRole("button", { name: /^Roadmap review,/ }),
		).toBeVisible();
		await expect(
			canvas.queryByRole("button", { name: /New event,/ }),
		).toBeNull();
	},
};

/** The month keeps showing where a new event will land once the form is open. */
export const NewInMonth: Story = {
	name: "New in the month",
	tags: ["!dev"],
	args: { url: `/calendar/month/${STORY_DATE}` },
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		await userEvent.click(
			await canvas.findByRole("button", { name: "New event" }),
		);
		const card = within(
			await screen.findByRole("dialog", { name: "New event" }),
		);
		await userEvent.click(card.getByRole("button", { name: "More options" }));
		await canvas.findByRole("form", { name: "New event" });
		await expect(
			canvas.getByRole("button", { name: /New event,/ }),
		).toBeVisible();
	},
};

/** The save adds to it, so the calendar reads the event back. */
const savedEvents = [...calendarStoryData.calendarEvents];

/** A new event has the focus once the calendar draws it. */
export const SavedEventFocused: Story = {
	name: "Saved event focused",
	tags: ["!dev"],
	args: { url: STORY_WEEK },
	beforeEach: () => {
		savedEvents.length = calendarStoryData.calendarEvents.length;
	},
	parameters: {
		msw: {
			handlers: [
				http.post("/api/calendar-events", () => {
					savedEvents.push(nightTrain);
					return HttpResponse.json({
						calendarObjectId: nightTrain.calendarObjectId,
						sends: [],
					});
				}),
				...mailHandlers(
					mailWorld({ ...calendarStoryData, calendarEvents: savedEvents }),
				),
			],
		},
	},
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		await userEvent.click(
			await canvas.findByRole("button", { name: "New event" }),
		);
		const card = within(
			await screen.findByRole("dialog", { name: "New event" }),
		);
		await userEvent.type(
			card.getByRole("textbox", { name: "Title" }),
			nightTrain.summary,
		);
		await userEvent.click(card.getByRole("button", { name: "Save" }));
		await waitFor(() =>
			expect(
				canvas.getByRole("button", { name: /^Night train,/ }),
			).toHaveFocus(),
		);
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

const taskHandlers = mailHandlers(
	mailWorld({
		...calendarStoryData,
		calendars: [...calendarStoryData.calendars, taskList],
		calendarTasks: [staffingTask],
	}),
);

export const Task: Story = {
	args: { url: `${STORY_WEEK}/task/${staffingTask.calendarTaskId}` },
	parameters: { msw: { handlers: taskHandlers } },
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

/** Every write finds a newer version of the task, which the calendar reads next. */
let storedTask: typeof staffingTask | undefined = staffingTask;
const refuseWrite = () => {
	storedTask = {
		...staffingTask,
		etag: "etag-2",
		summary: "Send staffing and room numbers",
		description: "Priya needs the rooms as well, before noon.",
		due: `${STORY_DATE}T11:00:00+02:00`,
		dueAt: `${STORY_DATE}T09:00:00Z`,
	};
	return HttpResponse.json(
		{ status: 412, message: "Precondition failed" },
		{ status: 412 },
	);
};
/** Or it finds that the task is gone. */
const missTask = () => {
	storedTask = undefined;
	return HttpResponse.json(
		{ status: 404, message: "no task in this calendar" },
		{ status: 404 },
	);
};
const TASK_PATH = `/api/calendar-tasks/${staffingTask.calendarTaskId}`;
const taskThatAnswers = (write: () => Response) =>
	({
		beforeEach: () => {
			storedTask = staffingTask;
		},
		parameters: {
			msw: {
				handlers: [
					http.get("/api/calendar-tasks", () =>
						HttpResponse.json({ items: storedTask ? [storedTask] : [] }),
					),
					http.get(TASK_PATH, () =>
						storedTask ? HttpResponse.json(storedTask) : missTask(),
					),
					http.patch(TASK_PATH, write),
					http.delete(TASK_PATH, write),
					http.post("/api/calendar-tasks", () => HttpResponse.error()),
					...taskHandlers,
				],
			},
		},
	}) satisfies Partial<Story>;
const changedTask = taskThatAnswers(refuseWrite);
const goneTask = taskThatAnswers(missTask);

const saveTypedTitle = async (card: ReturnType<typeof within>) => {
	await userEvent.click(await card.findByRole("button", { name: "Edit" }));
	const title = card.getByRole("textbox", { name: "Title" });
	// The popup takes the focus back before the form is painted. Only a script is faster.
	await new Promise(requestAnimationFrame);
	await userEvent.type(title, " to Sam");
	await userEvent.click(card.getByRole("button", { name: "Save" }));
	return title;
};

/** What was typed stays in the form, with the newer version and the choice below it. */
export const TaskChangedElsewhere: Story = {
	...Task,
	...changedTask,
	name: "Task changed elsewhere",
	play: async () => {
		const card = within(await screen.findByRole("dialog"));
		const title = await saveTypedTitle(card);
		const now = within(
			await card.findByRole("region", { name: "The task now" }),
		);
		await expect(
			now.getByText("Send staffing and room numbers"),
		).toBeInTheDocument();
		await expect(title).toHaveValue("Send staffing numbers to Sam");
		for (const name of ["Save mine", "Discard mine"]) {
			const choice = card.getByRole("button", { name });
			await waitFor(() => expect(choice).toBeVisible());
			const { bottom } = choice.getBoundingClientRect();
			await expect(bottom).toBeLessThanOrEqual(window.innerHeight);
		}
	},
};

export const TaskChangedElsewhereOnPhone: Story = {
	...TaskChangedElsewhere,
	name: "Task changed elsewhere on a phone",
	globals: { viewport: { value: "mobile", isRotated: false } },
};

/** The card shows the task as it is now, and the bin is off until "Delete anyway". */
export const TaskChangedBeforeDelete: Story = {
	...Task,
	...changedTask,
	name: "Task changed before Delete",
	play: async () => {
		const card = within(await screen.findByRole("dialog"));
		await userEvent.click(await card.findByRole("button", { name: "Delete" }));
		await expect(
			await card.findByRole("button", { name: "Delete anyway" }),
		).toBeInTheDocument();
		await expect(card.getByRole("button", { name: "Delete" })).toBeDisabled();
		await expect(
			card.getByRole("heading", { name: "Send staffing and room numbers" }),
		).toBeInTheDocument();
	},
};

export const TaskChangedBeforeDeleteOnPhone: Story = {
	...TaskChangedBeforeDelete,
	name: "Task changed before Delete on a phone",
	globals: { viewport: { value: "mobile", isRotated: false } },
};

/** What was typed stays, and the task leaves the calendar behind the card. */
export const TaskGoneWhileTyping: Story = {
	...Task,
	...goneTask,
	name: "Task deleted while typing",
	play: async ({ canvasElement }) => {
		const card = within(await screen.findByRole("dialog"));
		const title = await saveTypedTitle(card);
		await expect(
			await card.findByText(/^This task was deleted or moved, so/),
		).toBeInTheDocument();
		await expect(title).toHaveValue("Send staffing numbers to Sam");
		await waitFor(() =>
			expect(
				within(canvasElement).queryByRole("button", { name: /^Task: / }),
			).toBeNull(),
		);
	},
};

export const TaskGoneWhileTypingOnPhone: Story = {
	...TaskGoneWhileTyping,
	name: "Task deleted while typing on a phone",
	globals: { viewport: { value: "mobile", isRotated: false } },
};

/** Nobody knows if the new task was saved, so there is no second try. */
export const NewTaskWithoutAnswer: Story = {
	...TaskGoneWhileTyping,
	name: "New task without an answer",
	play: async () => {
		const card = within(await screen.findByRole("dialog"));
		const title = await saveTypedTitle(card);
		await userEvent.click(
			await card.findByRole("button", { name: "Save as a new task" }),
		);
		await expect(
			await card.findByText(/^This page can't tell if the new task was saved/),
		).toBeInTheDocument();
		await expect(
			card.queryByRole("button", { name: "Save as a new task" }),
		).toBeNull();
		await expect(title).toHaveValue("Send staffing numbers to Sam");
	},
};

export const NewTaskWithoutAnswerOnPhone: Story = {
	...NewTaskWithoutAnswer,
	name: "New task without an answer on a phone",
	globals: { viewport: { value: "mobile", isRotated: false } },
};

export const TaskGoneBeforeMarkDone: Story = {
	...Task,
	...goneTask,
	name: "Task deleted before Mark done",
	play: async () => {
		const card = within(await screen.findByRole("dialog"));
		await userEvent.click(
			await card.findByRole("button", { name: "Mark done" }),
		);
		await expect(
			await screen.findByRole("heading", {
				name: "This task was deleted or moved",
			}),
		).toBeInTheDocument();
	},
};

export const TaskGoneBeforeMarkDoneOnPhone: Story = {
	...TaskGoneBeforeMarkDone,
	name: "Task deleted before Mark done on a phone",
	globals: { viewport: { value: "mobile", isRotated: false } },
};

/**
 * The heading of an open card has the focus, and closing gives it to the block,
 * unless somebody has moved on to a new event.
 */
export const FocusInCard: Story = {
	name: "Focus in the card",
	tags: ["!dev"],
	args: { url: STORY_WEEK },
	parameters: { msw: { handlers: taskHandlers } },
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		const block = (name: RegExp) => canvas.findByRole("button", { name });
		const expectHeadingFocused = (name: string) =>
			waitFor(() =>
				expect(screen.getByRole("heading", { level: 2, name })).toHaveFocus(),
			);

		await userEvent.click(await block(/^Standup,/));
		await expectHeadingFocused("Standup");
		await userEvent.click(await block(/^Roadmap review,/));
		await expectHeadingFocused("Roadmap review");
		await userEvent.click(screen.getByRole("button", { name: "Close" }));
		const event = await block(/^Roadmap review,/);
		await waitFor(() => expect(event).toHaveFocus());

		await userEvent.click(await block(/^Task: Send staffing numbers/));
		await expectHeadingFocused("Send staffing numbers");
		await userEvent.keyboard("{Escape}");
		const task = await block(/^Task: Send staffing numbers/);
		await waitFor(() => expect(task).toHaveFocus());

		await userEvent.click(task);
		await expectHeadingFocused("Send staffing numbers");
		const card = screen.getByRole("dialog");
		await userEvent.click(canvas.getByRole("button", { name: "New event" }));
		await waitFor(() => expect(card).not.toBeInTheDocument());
		const draft = await screen.findByRole("dialog", { name: "New event" });
		await userEvent.keyboard("Lunch");
		await expect(
			within(draft).getByRole("textbox", { name: "Title" }),
		).toHaveValue("Lunch");
	},
};

/** The week is drawn before its tasks answer, and the popup before both. */
export const LinkedTask: Story = {
	...Task,
	name: "Linked task",
	parameters: {
		msw: {
			handlers: [afterThePopup("/api/calendar-tasks"), ...taskHandlers],
		},
	},
	play: besideItsBlock(staffingTask.summary),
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
