import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { expect, userEvent, within } from "storybook/test";
import {
	type CalendarTaskFields,
	CalendarTaskPopupCard,
} from "./calendar-task-popup.js";

const fields: CalendarTaskFields = {
	title: "Send staffing numbers",
	dueDate: "2026-06-10",
	dueTime: "14:30",
	description: "Share the updated headcount with the roadmap team.",
};
const none = () => {};

/** A task in its popup: shown, in its form, and after a press that a newer version refused. */
const meta = {
	title: "Design System/Calendar/Task popup",
	component: CalendarTaskPopupCard,
	args: {
		headingId: "task-heading",
		fields,
		dueText: "Due Wednesday 10 June · 14:30",
		listName: "Northwind tasks",
		completed: false,
		editing: null,
		onEdit: none,
		onChange: none,
		onCancel: none,
		onToggle: none,
		onSave: none,
		onDelete: none,
		onClose: none,
	},
	decorators: [
		(Story) => (
			<div className="max-w-[26rem] rounded-lg border border-border bg-popover">
				<Story />
			</div>
		),
	],
	render: function Card(args) {
		const [editing, setEditing] = useState(args.editing);
		return (
			<CalendarTaskPopupCard
				{...args}
				editing={editing}
				onEdit={() => setEditing(args.fields)}
				onChange={setEditing}
				onCancel={() => setEditing(null)}
			/>
		);
	},
} satisfies Meta<typeof CalendarTaskPopupCard>;
export default meta;

type Story = StoryObj<typeof meta>;

export const Shown: Story = {};

export const Editing: Story = { args: { editing: fields } };

const typed = { ...fields, title: "Send staffing numbers to Sam" };
const version = {
	title: "Send staffing and room numbers",
	description: "Priya needs the rooms as well, before noon.",
	dueText: "Due Wednesday 10 June · 11:00",
	completed: false,
};

/** The form keeps what was typed, and its own Save makes way for the choice. */
export const SaveMeetsNewerVersion: Story = {
	name: "Save meets a newer version",
	args: {
		editing: typed,
		changed: {
			text: "This task has changed since you opened it, so what you typed isn't saved. This is how it is now.",
			version,
			onSaveMine: none,
			onDiscardMine: none,
		},
	},
	play: async ({ canvasElement }) => {
		const card = within(canvasElement);
		await expect(card.queryByRole("button", { name: "Save" })).toBeNull();
		const title = card.getByRole("textbox", { name: "Title" });
		await userEvent.type(title, " today");
		await expect(title).toHaveValue("Send staffing numbers to Sam today");
	},
};

/** The bin is off, as there is nothing left to delete. */
export const SaveMeetsDeletedTask: Story = {
	name: "Save meets a task that is gone",
	args: {
		editing: typed,
		changed: {
			text: "This task was deleted or moved, so what you typed isn't saved.",
			onSaveAsNew: none,
			onDiscardMine: none,
			isDeleteOff: true,
		},
	},
};

/** The popup closes after this, so nothing can be typed that isn't sent. */
export const NewTaskOnItsWay: Story = {
	name: "New task on its way",
	args: { ...SaveMeetsDeletedTask.args, busy: true },
	play: async ({ canvasElement }) => {
		const card = within(canvasElement);
		for (const name of ["Title", "Description"])
			await expect(card.getByRole("textbox", { name })).toBeDisabled();
	},
};

/** Another try could make a second task, so there is none. */
export const NewTaskWithoutAnswer: Story = {
	name: "New task without an answer",
	args: {
		editing: typed,
		changed: {
			text: "This page can't tell if the new task was saved. Check your calendar before you add it again.",
			onDiscardMine: none,
			isDeleteOff: true,
		},
	},
};

/** The bin is off, so a quick second press can't delete what nobody has read. */
export const DeleteMeetsNewerVersion: Story = {
	name: "Delete meets a newer version",
	args: {
		fields: { ...fields, ...version },
		dueText: version.dueText,
		changed: {
			text: "This task has changed since you opened it, so it isn't deleted. This is how it is now.",
			onDeleteAnyway: none,
			isDeleteOff: true,
		},
	},
};
