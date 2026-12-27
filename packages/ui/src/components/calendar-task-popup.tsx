import type { Ref } from "react";
import { CalendarDays, Square, SquareCheckBig, Trash, X } from "../icons.js";
import { cn } from "../lib/cn.js";
import {
	type CalendarFailure,
	CalendarFailureBlock,
} from "./calendar-event-popup.js";
import { SeverityAlert } from "./failure-alert.js";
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

/** A press that did nothing, because the task has a newer version or is gone. */
export interface CalendarTaskChanged {
	/** What wasn't done: "so what you typed isn't saved". */
	text: string;
	/** The newer version, while the form stands in its place. */
	version?: Pick<CalendarTaskFields, "title" | "description"> & {
		dueText: string;
		completed: boolean;
	};
	/** After a save: put what the form holds over the newer version. */
	onSaveMine?: () => void;
	/** After a save on a task that is gone: put what the form holds in a new one. */
	onSaveAsNew?: () => void;
	/** After a save: let go of what the form holds. */
	onDiscardMine?: () => void;
	/** After a delete: delete the newer version. */
	onDeleteAnyway?: () => void;
	/** The bin has nothing to delete, or would delete what nobody has read. */
	isDeleteOff?: boolean;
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
	changed?: CalendarTaskChanged;
	/** On the failure or the newer version, whichever is shown. */
	failureRef?: Ref<HTMLDivElement>;
}

/** The buttons of this alert are for a thumb on a phone. */
const TOUCH = "min-h-11 desktop:min-h-7";

/**
 * The newer version stands beside the form and not in its place, so what was
 * typed stays until the person chooses.
 */
function TaskChangedAlert({
	changed: {
		text,
		version,
		onSaveMine,
		onSaveAsNew,
		onDiscardMine,
		onDeleteAnyway,
	},
	busy,
	focusRef,
}: {
	changed: CalendarTaskChanged;
	busy: boolean;
	focusRef?: Ref<HTMLDivElement>;
}) {
	return (
		<SeverityAlert
			severity="warning"
			ref={focusRef}
			tabIndex={-1}
			className="outline-none"
			title={text}
		>
			{version && (
				<section
					aria-label="The task now"
					// biome-ignore lint/a11y/noNoninteractiveTabindex: it scrolls, so the keyboard has to reach it
					tabIndex={0}
					className="max-h-40 w-full overflow-y-auto rounded-md border border-border px-2 py-1.5 text-wrap text-foreground"
				>
					<div className="font-medium">
						{version.title === "" ? "(No title)" : version.title}
					</div>
					<div className="text-muted-foreground">
						{version.dueText}
						{version.completed && " · Done"}
					</div>
					<div className="whitespace-pre-wrap">
						{version.description === ""
							? "(No description)"
							: version.description}
					</div>
				</section>
			)}
			{onSaveMine && (
				<Button
					size="sm"
					variant="secondary"
					className={TOUCH}
					onClick={onSaveMine}
					disabled={busy}
				>
					Save mine
				</Button>
			)}
			{onSaveAsNew && (
				<Button
					size="sm"
					variant="secondary"
					className={TOUCH}
					onClick={onSaveAsNew}
					disabled={busy}
				>
					Save as a new task
				</Button>
			)}
			{onDiscardMine && (
				<Button
					size="sm"
					variant="secondary"
					// It keeps its place when the button beside it goes away.
					className={cn(TOUCH, "ml-auto")}
					onClick={onDiscardMine}
					disabled={busy}
				>
					Discard mine
				</Button>
			)}
			{onDeleteAnyway && (
				<Button
					size="sm"
					variant="secondary"
					className={TOUCH}
					onClick={onDeleteAnyway}
					disabled={busy}
				>
					Delete anyway
				</Button>
			)}
		</SeverityAlert>
	);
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
	changed,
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
						disabled={busy}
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
					disabled={busy || changed?.isDeleteOff}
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
						// Enter sends the form also when its Save has made way for the choice.
						if (!changed?.onDiscardMine) onSave();
					}}
				>
					<h2 id={headingId} className="sr-only">
						Edit task
					</h2>
					{/* The popup closes once the new task is there, and what was typed since would go with it. */}
					<fieldset
						disabled={busy && changed?.onSaveAsNew !== undefined}
						className="contents"
					>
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
					</fieldset>
					{!changed?.onDiscardMine && (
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
					)}
				</form>
			)}
			{failure && (
				<CalendarFailureBlock failure={failure} focusRef={failureRef} />
			)}
			{changed && (
				<TaskChangedAlert changed={changed} busy={busy} focusRef={failureRef} />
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
