import type { Ref } from "react";
import { CalendarDays, Square, SquareCheckBig, Trash, X } from "../icons.js";
import { cn } from "../lib/cn.js";
import {
	type CalendarFailure,
	CalendarFailureBlock,
} from "./calendar-event-popup.js";
import { Button } from "./ui/button.js";
import { Input } from "./ui/input.js";
import { Textarea } from "./ui/textarea.js";

/** A task's editable fields, in the form the popup edits them. */
export interface CalendarTaskFields {
	title: string;
	/** `YYYY-MM-DD`. */
	dueDate: string;
	/** `HH:MM`, empty for a task due on a day. */
	dueTime: string;
	description: string;
}

export interface CalendarTaskPopupCardProps {
	headingId: string;
	headingRef?: Ref<HTMLHeadingElement>;
	fields: CalendarTaskFields;
	/** "Due Thursday 5 November". */
	dueText: string;
	listName: string;
	completed: boolean;
	/** What the edit form holds, or null while the task is only shown. */
	editing: CalendarTaskFields | null;
	onEdit: () => void;
	onChange: (fields: CalendarTaskFields) => void;
	onCancel: () => void;
	onToggle: () => void;
	onSave: () => void;
	onDelete: () => void;
	onClose: () => void;
	busy?: boolean;
	failure?: CalendarFailure;
	failureRef?: Ref<HTMLDivElement>;
}

/** A task's popup: title, due date, list and description, with Mark done, Edit and Delete. */
export function CalendarTaskPopupCard({
	headingId,
	headingRef,
	fields,
	dueText,
	listName,
	completed,
	editing,
	onEdit,
	onChange,
	onCancel,
	onToggle,
	onSave,
	onDelete,
	onClose,
	busy = false,
	failure,
	failureRef,
}: CalendarTaskPopupCardProps) {
	return (
		<div className="flex flex-col gap-3 p-3">
			<div className="flex justify-end gap-1">
				{editing === null && (
					<Button
						variant="ghost"
						size="lg"
						onClick={onEdit}
						className="text-primary"
					>
						Edit
					</Button>
				)}
				<Button
					variant="ghost"
					size="icon-lg"
					aria-label="Delete"
					onClick={onDelete}
					disabled={busy}
					className="text-muted-foreground"
				>
					<Trash className="size-4" />
				</Button>
				<Button
					variant="ghost"
					size="icon-lg"
					aria-label="Close"
					onClick={onClose}
					className="text-muted-foreground"
				>
					<X className="size-4" />
				</Button>
			</div>
			{editing === null ? (
				<div className="flex flex-col gap-2 px-2">
					<h2
						id={headingId}
						ref={headingRef}
						tabIndex={-1}
						className={cn(
							"text-xl font-normal break-words text-foreground outline-none",
							completed && "text-muted-foreground line-through",
						)}
					>
						{fields.title === "" ? "(No title)" : fields.title}
					</h2>
					<p className="text-dense text-muted-foreground">{dueText}</p>
					<p className="flex items-center gap-2 text-dense">
						<CalendarDays className="size-4 text-faint" aria-label="List" />
						{listName}
					</p>
					{fields.description !== "" && (
						<p className="text-dense whitespace-pre-wrap break-words">
							{fields.description}
						</p>
					)}
				</div>
			) : (
				<form
					className="flex flex-col gap-2 px-2"
					onSubmit={(event) => {
						event.preventDefault();
						onSave();
					}}
				>
					<h2 id={headingId} className="sr-only">
						Edit task
					</h2>
					<Input
						aria-label="Title"
						value={editing.title}
						onChange={(event) =>
							onChange({ ...editing, title: event.target.value })
						}
					/>
					<div className="flex gap-2">
						<Input
							type="date"
							aria-label="Due date"
							value={editing.dueDate}
							onChange={(event) =>
								event.target.value !== "" &&
								onChange({ ...editing, dueDate: event.target.value })
							}
						/>
						<Input
							type="time"
							aria-label="Due time"
							value={editing.dueTime}
							onChange={(event) =>
								onChange({ ...editing, dueTime: event.target.value })
							}
						/>
					</div>
					<Textarea
						aria-label="Description"
						rows={3}
						value={editing.description}
						onChange={(event) =>
							onChange({ ...editing, description: event.target.value })
						}
					/>
					<div className="flex justify-end gap-2">
						<Button
							variant="outline"
							size="lg"
							onClick={onCancel}
							disabled={busy}
						>
							Cancel
						</Button>
						<Button size="lg" type="submit" disabled={busy}>
							Save
						</Button>
					</div>
				</form>
			)}
			{failure && (
				<CalendarFailureBlock failure={failure} focusRef={failureRef} />
			)}
			{editing === null && (
				<div className="flex justify-end px-2">
					<Button
						variant="outline"
						size="lg"
						onClick={onToggle}
						disabled={busy}
					>
						{completed ? (
							<Square className="size-4" aria-hidden="true" />
						) : (
							<SquareCheckBig className="size-4" aria-hidden="true" />
						)}
						{completed ? "Mark not done" : "Mark done"}
					</Button>
				</div>
			)}
		</div>
	);
}
