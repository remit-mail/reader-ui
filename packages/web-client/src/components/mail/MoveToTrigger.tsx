import {
	Button,
	cn,
	ErrorState,
	type FolderTreeNode,
	FolderTreePicker,
	Popover,
	PopoverContent,
	PopoverTrigger,
	SidePanel,
	useOverlayScope,
} from "@remit/ui";
import { FolderInput } from "@remit/ui/icons";
import { type ComponentProps, useCallback, useMemo, useState } from "react";
import { useFolderAppointments } from "../../hooks/useArchiveMailbox";
import { useCreateMailbox } from "../../hooks/useCreateMailbox";
import { useFolderLabelTranslator } from "../../hooks/useFolderLabelTranslator";
import { useIsDesktop } from "../../hooks/useMediaQuery";
import { useAccountFolders } from "../../hooks/useSidebar";
import { buildMoveOptions, folderDelimiter } from "../../lib/move-options";

interface MoveToTriggerProps {
	accountId: string;
	currentMailboxId: string;
	onMove: (destinationMailboxId: string) => void;
	disabled?: boolean;
	/**
	 * When set, replaces the default `Move to folder` label with a hint and
	 * disables the trigger. Used by the bulk-action toolbar to surface the
	 * cross-account selection guard inline.
	 */
	disabledHint?: string;
	/**
	 * Render style for the trigger. `icon-only` renders a 44px icon button
	 * (mobile selection top bar / per-message overflow), `compact` renders
	 * a small label+icon button (desktop bulk toolbar).
	 */
	variant?: "icon-only" | "compact";
	/**
	 * Optional accessible label override for the trigger button.
	 */
	label?: string;
	/**
	 * Mount with the picker already open. Carries a Move pressed before the
	 * account behind the mailbox had resolved through to the picker it asked
	 * for, rather than dropping the press once the button appears (#818).
	 */
	defaultOpen?: boolean;
}

const TRIGGER_BASE =
	"inline-flex items-center justify-center transition-colors";

const ICON_TRIGGER = cn(
	TRIGGER_BASE,
	"min-h-11 min-w-11 rounded-md hover:bg-muted",
);

const COMPACT_TRIGGER = cn(
	TRIGGER_BASE,
	"min-h-11 gap-1.5 px-3 rounded-md text-dense font-medium hover:bg-muted",
);

export const MoveToTrigger = ({
	accountId,
	currentMailboxId,
	onMove,
	disabled = false,
	disabledHint,
	variant = "icon-only",
	label,
	defaultOpen = false,
}: MoveToTriggerProps) => {
	const [isOpen, setIsOpen] = useState(defaultOpen);
	const [pickedId, setPickedId] = useState<string>();
	const isDesktop = useIsDesktop();
	const triggerLabel = label ?? "Move to folder";
	const translator = useFolderLabelTranslator();

	const {
		folders: mailboxes,
		isPending,
		isError,
		error,
		refetch,
	} = useAccountFolders(accountId, { enabled: isOpen });
	const folderAppointments = useFolderAppointments(accountId);
	const { createFolderIn } = useCreateMailbox(accountId);

	const options = useMemo<FolderTreeNode[]>(
		() =>
			buildMoveOptions({
				mailboxes,
				folderAppointments,
				currentMailboxId,
				translator,
			}),
		[mailboxes, folderAppointments, currentMailboxId, translator],
	);
	const delimiter = folderDelimiter(mailboxes);

	const picked = options.find((option) => option.id === pickedId);

	const close = useCallback(() => {
		setIsOpen(false);
		setPickedId(undefined);
	}, []);

	// Tapping a folder both picks it and opens it, so the move waits for a
	// confirmation — otherwise the first tap would fire before the user could
	// reach anything nested inside it.
	const handleMove = useCallback(() => {
		if (!picked) return;
		close();
		onMove(picked.id);
	}, [picked, close, onMove]);

	// On the shared overlay stack, so Escape closes the picker and not the
	// conversation under it. On a phone the sheet declares itself.
	useOverlayScope({
		id: "move-to",
		open: isOpen && isDesktop,
		answers: { back: close },
	});

	const isTriggerDisabled = disabled || !!disabledHint;

	const triggerProps: ComponentProps<"button"> = {
		type: "button",
		"aria-label": triggerLabel,
		disabled: isTriggerDisabled,
		title: disabledHint,
		className: variant === "icon-only" ? ICON_TRIGGER : COMPACT_TRIGGER,
		children: (
			<>
				<FolderInput
					className={variant === "icon-only" ? "size-5" : "size-4"}
				/>
				{variant === "compact" && (
					<span className="hidden sm:inline">Move</span>
				)}
			</>
		),
	};

	const pickerBody = isPending ? (
		<div className="px-3 py-5 text-dense text-muted-foreground">
			Loading folders…
		</div>
	) : isError ? (
		<div className="p-3">
			<ErrorState
				variant="inline"
				title="Couldn't load folders"
				error={error}
				onRetry={() => refetch()}
			/>
		</div>
	) : (
		<FolderTreePicker
			folders={options}
			selectedId={pickedId}
			delimiter={delimiter}
			onSelect={setPickedId}
			onCreateFolder={createFolderIn}
			onCancel={close}
			// A phone must not raise its keyboard before the filter is wanted.
			autoFocusFilter={isDesktop}
			labels={{
				filterPlaceholder: "Filter folders…",
				filterAriaLabel: "Filter folders",
			}}
		/>
	);

	const confirmBar = picked && (
		<div className="shrink-0 border-t border-border p-2">
			<Button
				variant="primary"
				onClick={handleMove}
				className="h-11 w-full font-semibold"
			>
				{`Move to ${picked.label}`}
			</Button>
		</div>
	);

	if (!isDesktop)
		return (
			<>
				<button
					{...triggerProps}
					aria-haspopup="dialog"
					aria-expanded={isOpen}
					onClick={() => setIsOpen(true)}
				/>
				<SidePanel
					open={isOpen}
					onClose={close}
					title="Move to folder"
					phone="sheet"
				>
					{pickerBody}
					{confirmBar}
				</SidePanel>
			</>
		);

	return (
		<Popover
			open={isOpen}
			onOpenChange={(open) => (open ? setIsOpen(true) : close())}
		>
			<PopoverTrigger {...triggerProps} />
			<PopoverContent
				align="end"
				aria-label="Move to folder"
				className="max-h-96 gap-0 p-0"
			>
				{pickerBody}
				{confirmBar}
			</PopoverContent>
		</Popover>
	);
};
