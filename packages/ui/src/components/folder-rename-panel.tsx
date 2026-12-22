import { useId } from "react";
import { Button } from "./button.js";
import { FieldLabel } from "./field-label.js";
import { Input } from "./input.js";
import { SidePanel } from "./side-panel.js";

export interface FolderRenamePanelProps {
	open: boolean;
	/** The folder as it reads now. */
	folderLabel: string;
	/** What the folder falls back to once the name is cleared. */
	defaultLabel: string;
	name: string;
	onNameChange: (name: string) => void;
	onSubmit: () => void;
	onClose: () => void;
	pending?: boolean;
	error?: string;
}

/**
 * Renames a folder for this account. The name is Remit's own — the folder keeps
 * its place and its path on the mail server — so clearing it puts the folder
 * back to what the server calls it.
 */
export const FolderRenamePanel = ({
	open,
	folderLabel,
	defaultLabel,
	name,
	onNameChange,
	onSubmit,
	onClose,
	pending = false,
	error,
}: FolderRenamePanelProps) => {
	const fieldId = useId();

	return (
		<SidePanel open={open} onClose={onClose} title={`Rename ${folderLabel}`}>
			<div>
				<FieldLabel htmlFor={fieldId}>Folder name</FieldLabel>
				<Input
					id={fieldId}
					value={name}
					placeholder={defaultLabel}
					onChange={(event) => onNameChange(event.target.value)}
					onKeyDown={(event) => {
						if (event.key !== "Enter") return;
						event.preventDefault();
						onSubmit();
					}}
				/>
			</div>
			<p className="text-xs text-muted-foreground">
				Shown everywhere in Remit. Leave it blank to use{" "}
				<span className="font-medium text-foreground">{defaultLabel}</span>.
			</p>
			{error && (
				<p className="text-xs text-destructive" role="alert">
					{error}
				</p>
			)}
			<div className="flex gap-2">
				<Button variant="primary" onClick={onSubmit} disabled={pending}>
					{pending ? "Saving…" : "Save name"}
				</Button>
				<Button variant="secondary" onClick={onClose}>
					Cancel
				</Button>
			</div>
		</SidePanel>
	);
};
