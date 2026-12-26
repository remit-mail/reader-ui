import { CircleAlert, LoaderCircle, Paperclip, X } from "../icons.js";
import { formatByteSize } from "../lib/attachment-file.js";
import { cn } from "../lib/cn.js";
import { Button } from "./ui/button.js";

/**
 * Where one file on a draft stands. A refusal cannot be built without the
 * sentence that says why, and says whether pressing again can change it: a
 * file over the cap stays over the cap, a dropped connection may not.
 */
export type ComposeAttachmentState =
	/** A file of the forwarded message, which goes along and isn't on the draft yet. */
	| { status: "waiting" }
	| { status: "adding" }
	| { status: "uploading" }
	| { status: "attached" }
	| { status: "failed"; reason: string; retryable: boolean };

export interface ComposeAttachmentItem {
	key: string;
	filename: string;
	sizeBytes: number;
	state: ComposeAttachmentState;
}

export interface ComposeAttachmentsProps {
	items: readonly ComposeAttachmentItem[];
	onRemove: (key: string) => void;
	onRetry: (key: string) => void;
	className?: string;
}

const PROGRESS: Partial<Record<ComposeAttachmentState["status"], string>> = {
	waiting: " · Goes along",
	adding: " · Adding…",
	uploading: " · Uploading…",
};

const StateIcon = ({ state }: { state: ComposeAttachmentState }) => {
	if (state.status === "uploading" || state.status === "adding") {
		return (
			<LoaderCircle
				className="size-4 shrink-0 animate-spin text-faint"
				aria-hidden
			/>
		);
	}
	if (state.status === "failed") {
		return (
			<CircleAlert className="size-4 shrink-0 text-destructive" aria-hidden />
		);
	}
	return <Paperclip className="size-4 shrink-0 text-faint" aria-hidden />;
};

/**
 * The files a message is going out with, while it is being written: each one's
 * name and size, whether it has arrived, and a control that takes it off.
 * Nothing is dropped quietly — a file the server refused stays in the list with
 * the reason until it is removed.
 */
export function ComposeAttachments({
	items,
	onRemove,
	onRetry,
	className,
}: ComposeAttachmentsProps) {
	if (items.length === 0) return null;

	return (
		<ul
			aria-label="Attached files"
			data-testid="compose-attachments"
			className={cn("flex flex-col gap-1 px-3 py-2", className)}
		>
			{items.map((item) => (
				<li
					key={item.key}
					data-testid="compose-attachment"
					data-state={item.state.status}
					className={cn(
						"rounded-md border bg-card",
						item.state.status === "failed"
							? "border-destructive/40"
							: "border-border",
					)}
				>
					<div className="flex items-center gap-2 px-2 desktop:py-1.5">
						<StateIcon state={item.state} />
						<span className="min-w-0 flex-1">
							<bdi
								className="block truncate text-dense text-foreground"
								title={item.filename}
							>
								{item.filename}
							</bdi>
							<span className="block text-xs text-faint">
								{formatByteSize(item.sizeBytes)}
								{PROGRESS[item.state.status]}
							</span>
						</span>
						{item.state.status === "failed" && item.state.retryable && (
							<Button
								variant="link"
								size="xs"
								className="min-h-11 desktop:min-h-6"
								onClick={() => onRetry(item.key)}
							>
								Try again
							</Button>
						)}
						<Button
							variant="ghost"
							size="icon"
							aria-label={`Remove ${item.filename}`}
							onClick={() => onRemove(item.key)}
							className="size-11 text-muted-foreground desktop:size-8"
						>
							<X className="size-4" aria-hidden />
						</Button>
					</div>
					{item.state.status === "failed" && (
						<p
							role="alert"
							data-testid="compose-attachment-error"
							className="border-t border-destructive/30 tint [--c:var(--fabric-bad)] px-2 py-1.5 text-xs"
						>
							{item.state.reason}
						</p>
					)}
				</li>
			))}
		</ul>
	);
}
