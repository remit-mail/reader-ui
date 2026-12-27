import { useRef } from "react";
import { Baseline, LoaderCircle, Paperclip, Send, Trash } from "../icons.js";
import { cn } from "../lib/cn.js";
import { Button } from "./ui/button.js";

/**
 * What the draft is doing, and — when it is not being saved — the sentence that
 * says why. Built the same way as `ComposeSendState` and for the same reason:
 * a composer holding text it is not persisting must never be able to say so
 * without saying what is missing. The bare "idle" this replaces rendered
 * nothing at all, so a message that could not be saved yet looked identical to
 * one that had nothing to save.
 */
export type ComposeSaveState =
	| { status: "idle" }
	| { status: "saving" }
	| { status: "saved" }
	| { status: "error" }
	| { status: "unsaved"; reason: string };

/**
 * Whether Send can act, and when it cannot, the sentence that says why.
 *
 * A blocked state cannot be built without its reason, so no arrangement of
 * props produces a Send press that reports nothing. The pair this replaces
 * could: a message with no recipient set `canSend` false and left the reason
 * undefined, and the press did nothing at all.
 */
export type ComposeSendState =
	| { status: "ready" }
	| { status: "sending" }
	| { status: "blocked"; reason: string };

export interface ComposeActionBarProps {
	send: ComposeSendState;
	onSend: () => void;
	/** Called with the reason when Send is pressed while it cannot act. */
	onBlocked: (reason: string) => void;
	onDiscard: () => void;
	save?: ComposeSaveState;
	/** Called with the files picked. Absent, the composer offers no attach control. */
	onAttach?: (files: File[]) => void;
	/** Shows and hides the formatting row. Absent, the row is always there. */
	formatting?: { isOpen: boolean; onToggle: () => void };
}

const AttachControl = ({
	disabled,
	onAttach,
}: {
	disabled: boolean;
	onAttach: (files: File[]) => void;
}) => {
	const inputRef = useRef<HTMLInputElement>(null);
	return (
		<>
			<Button
				variant="ghost"
				size="icon-lg"
				aria-label="Attach files"
				title="Attach files"
				aria-busy={disabled}
				className="size-11"
				data-testid="compose-attach"
				onClick={() => {
					if (disabled) return;
					inputRef.current?.click();
				}}
			>
				<Paperclip />
			</Button>
			<input
				ref={inputRef}
				type="file"
				multiple
				hidden
				data-testid="compose-attach-input"
				onChange={(event) => {
					const files = Array.from(event.currentTarget.files ?? []);
					event.currentTarget.value = "";
					if (files.length > 0) onAttach(files);
				}}
			/>
		</>
	);
};

const SaveStateIndicator = ({ save }: { save: ComposeSaveState }) => {
	if (save.status === "saving") {
		return (
			<output className="animate-pulse text-xs text-muted-foreground">
				Saving...
			</output>
		);
	}
	if (save.status === "saved") {
		return (
			<output className="text-xs text-muted-foreground">Draft saved</output>
		);
	}
	if (save.status === "error") {
		return <output className="text-xs text-destructive">Save failed</output>;
	}
	if (save.status === "unsaved") {
		return (
			<output className="truncate text-xs text-warning">{save.reason}</output>
		);
	}
	return null;
};

/**
 * Compose footer: Send + Discard. Send stays pressable when it cannot act and
 * says why on press instead of greying out — a dead control leaves the user
 * guessing whether the app is broken or the message is. The pill keeps a fixed
 * min-height so it never clips below the fold on mobile.
 */
export function ComposeActionBar({
	send,
	onSend,
	onBlocked,
	onDiscard,
	save = { status: "idle" },
	onAttach,
	formatting,
}: ComposeActionBarProps) {
	const sending = send.status === "sending";
	const blockedReason = send.status === "blocked" ? send.reason : undefined;

	return (
		<div className="flex items-center justify-between border-t border-border px-3 py-2">
			<div className="flex min-w-0 items-center gap-3">
				<Button
					aria-busy={sending}
					title={blockedReason}
					className="min-h-11 shrink-0 px-4"
					data-testid="compose-send"
					onClick={() => {
						if (sending) return;
						if (blockedReason !== undefined) {
							onBlocked(blockedReason);
							return;
						}
						onSend();
					}}
				>
					{sending ? <LoaderCircle className="animate-spin" /> : <Send />}
					Send
				</Button>
				{onAttach && <AttachControl disabled={sending} onAttach={onAttach} />}
				{formatting && (
					<Button
						variant="ghost"
						size="icon-lg"
						aria-label="Formatting"
						aria-pressed={formatting.isOpen}
						className={cn(
							"size-11 shrink-0",
							formatting.isOpen && "tint [--c:var(--fabric-accent)]",
						)}
						// The text keeps focus, or a phone puts its keyboard away.
						onMouseDown={(event) => event.preventDefault()}
						onClick={formatting.onToggle}
					>
						<Baseline />
					</Button>
				)}
				<SaveStateIndicator save={save} />
			</div>
			<Button
				variant="ghost"
				size="icon-lg"
				aria-busy={sending}
				aria-label="Discard"
				className="size-11 hover:text-destructive"
				onClick={() => {
					if (sending) return;
					onDiscard();
				}}
			>
				<Trash />
			</Button>
		</div>
	);
}
