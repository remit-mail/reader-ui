import { $isLinkNode, TOGGLE_LINK_COMMAND } from "@lexical/link";
import { useLexicalComposerContext } from "@lexical/react/LexicalComposerContext";
import { $createQuoteNode, $isQuoteNode } from "@lexical/rich-text";
import { $setBlocksType } from "@lexical/selection";
import { $findMatchingParent, mergeRegister } from "@lexical/utils";
import {
	$createParagraphNode,
	$getSelection,
	$isRangeSelection,
	CAN_REDO_COMMAND,
	CAN_UNDO_COMMAND,
	COMMAND_PRIORITY_LOW,
	FORMAT_TEXT_COMMAND,
	REDO_COMMAND,
	SELECTION_CHANGE_COMMAND,
	UNDO_COMMAND,
} from "lexical";
import { useCallback, useEffect, useRef, useState } from "react";
import { Bold, Italic, Link, Quote, Redo2, Undo2 } from "../icons.js";
import { cn } from "../lib/cn.js";
import { Button } from "./ui/button.js";
import { Input } from "./ui/input.js";

const ToolbarButton = ({
	isActive,
	onClick,
	children,
	title,
}: {
	isActive: boolean;
	onClick: () => void;
	children: React.ReactNode;
	title: string;
}) => (
	<Button
		variant="ghost"
		onMouseDown={(e) => {
			e.preventDefault();
			onClick();
		}}
		title={title}
		aria-label={title}
		aria-pressed={isActive}
		className={cn(
			"size-11 min-w-7 shrink",
			isActive ? "tint [--c:var(--fabric-accent)]" : "text-muted-foreground",
		)}
	>
		{children}
	</Button>
);

interface ToolbarState {
	bold: boolean;
	italic: boolean;
	quote: boolean;
	link: string | null;
	canUndo: boolean;
	canRedo: boolean;
}

const INITIAL_STATE: ToolbarState = {
	bold: false,
	italic: false,
	quote: false,
	link: null,
	canUndo: false,
	canRedo: false,
};

export interface RichTextToolbarProps {
	/**
	 * Pinned to the right of the strip, outside the part that scrolls. The
	 * language chip and the mode toggle ride here, in that order, so one
	 * Shift+Tab out of the body reaches the toggle and two reach the chip.
	 */
	trailing?: React.ReactNode;
	hidden?: boolean;
}

export const RichTextToolbar = ({ trailing, hidden }: RichTextToolbarProps) => {
	const [editor] = useLexicalComposerContext();
	const [state, setState] = useState<ToolbarState>(INITIAL_STATE);
	const [linkDraft, setLinkDraft] = useState<string | null>(null);
	const linkInput = useRef<HTMLInputElement>(null);

	const readSelection = useCallback(() => {
		const selection = $getSelection();
		if (!$isRangeSelection(selection)) return;
		const anchor = selection.anchor.getNode();
		const link = $findMatchingParent(anchor, $isLinkNode);
		const quote = $findMatchingParent(anchor, $isQuoteNode);
		// React can run an updater after Lexical has stopped reading, so the nodes
		// are read here.
		const read = {
			bold: selection.hasFormat("bold"),
			italic: selection.hasFormat("italic"),
			quote: quote !== null,
			link: $isLinkNode(link) ? link.getURL() : null,
		};
		setState((previous) => ({ ...previous, ...read }));
	}, []);

	useEffect(
		() =>
			mergeRegister(
				editor.registerUpdateListener(({ editorState }) => {
					editorState.read(readSelection);
				}),
				editor.registerCommand(
					SELECTION_CHANGE_COMMAND,
					() => {
						readSelection();
						return false;
					},
					COMMAND_PRIORITY_LOW,
				),
				editor.registerCommand(
					CAN_UNDO_COMMAND,
					(canUndo) => {
						setState((previous) => ({ ...previous, canUndo }));
						return false;
					},
					COMMAND_PRIORITY_LOW,
				),
				editor.registerCommand(
					CAN_REDO_COMMAND,
					(canRedo) => {
						setState((previous) => ({ ...previous, canRedo }));
						return false;
					},
					COMMAND_PRIORITY_LOW,
				),
			),
		[editor, readSelection],
	);

	useEffect(() => {
		if (linkDraft !== null) linkInput.current?.focus();
	}, [linkDraft]);

	const toggleQuote = () => {
		editor.update(() => {
			const selection = $getSelection();
			if (!$isRangeSelection(selection)) return;
			$setBlocksType(selection, () =>
				state.quote ? $createParagraphNode() : $createQuoteNode(),
			);
		});
	};

	const applyLink = (url: string) => {
		const trimmed = url.trim();
		editor.dispatchCommand(
			TOGGLE_LINK_COMMAND,
			trimmed === "" ? null : trimmed,
		);
		setLinkDraft(null);
		editor.focus();
	};

	return (
		// The toolbar and the body share one scroller, so twenty lines of typing
		// would carry the toolbar off the top of the compose window with them.
		<div
			hidden={hidden}
			className="sticky top-0 z-10 border-b border-border bg-background"
		>
			<div className="flex items-center gap-2 px-3 py-1">
				{/* The buttons narrow on a phone so that none is cut. Past their
				    minimum the cluster scrolls, which takes `min-w-0`: without it the
				    trailing control is pushed off the edge. */}
				<div
					data-testid="compose-format-cluster"
					className="flex min-w-0 items-center gap-0.5 overflow-x-auto"
				>
					<ToolbarButton
						isActive={state.bold}
						onClick={() => editor.dispatchCommand(FORMAT_TEXT_COMMAND, "bold")}
						title="Bold (Ctrl+B)"
					>
						<Bold className="size-4" />
					</ToolbarButton>
					<ToolbarButton
						isActive={state.italic}
						onClick={() =>
							editor.dispatchCommand(FORMAT_TEXT_COMMAND, "italic")
						}
						title="Italic (Ctrl+I)"
					>
						<Italic className="size-4" />
					</ToolbarButton>
					<ToolbarButton
						isActive={state.link !== null}
						onClick={() => setLinkDraft(state.link ?? "https://")}
						title="Link (Ctrl+K)"
					>
						<Link className="size-4" />
					</ToolbarButton>
					<ToolbarButton
						isActive={state.quote}
						onClick={toggleQuote}
						title="Blockquote"
					>
						<Quote className="size-4" />
					</ToolbarButton>
					<div className="mx-1.5 h-4 w-px shrink-0 bg-border" />
					<ToolbarButton
						isActive={false}
						onClick={() => editor.dispatchCommand(UNDO_COMMAND, undefined)}
						title="Undo (Ctrl+Z)"
					>
						<Undo2 className={`size-4 ${state.canUndo ? "" : "opacity-40"}`} />
					</ToolbarButton>
					<ToolbarButton
						isActive={false}
						onClick={() => editor.dispatchCommand(REDO_COMMAND, undefined)}
						title="Redo (Ctrl+Y)"
					>
						<Redo2 className={`size-4 ${state.canRedo ? "" : "opacity-40"}`} />
					</ToolbarButton>
				</div>
				{trailing && (
					<div className="ml-auto flex shrink-0 items-center gap-1">
						{trailing}
					</div>
				)}
			</div>
			{linkDraft !== null && (
				<div className="flex items-center gap-2 border-t border-border px-3 py-1.5">
					<Input
						ref={linkInput}
						type="url"
						value={linkDraft}
						aria-label="Link address"
						placeholder="https://example.com"
						className="flex-1"
						onChange={(e) => setLinkDraft(e.target.value)}
						onKeyDown={(e) => {
							if (e.key === "Enter") {
								e.preventDefault();
								applyLink(linkDraft);
							}
							if (e.key === "Escape") {
								e.preventDefault();
								setLinkDraft(null);
								editor.focus();
							}
						}}
					/>
					<Button
						variant="link"
						size="xs"
						className="px-0"
						onClick={() => applyLink(linkDraft)}
					>
						Apply
					</Button>
					{state.link !== null && (
						<Button
							variant="ghost"
							size="xs"
							className="text-muted-foreground"
							onClick={() => applyLink("")}
						>
							Remove
						</Button>
					)}
				</div>
			)}
		</div>
	);
};
