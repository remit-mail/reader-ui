import { ConfirmPrompt } from "@remit/ui";

/** Asks before an event someone is writing is thrown away. */
export function DiscardDraftPrompt({
	isOpen,
	onDiscard,
	onKeep,
}: {
	isOpen: boolean;
	onDiscard: () => void;
	onKeep: () => void;
}) {
	return (
		<ConfirmPrompt
			isOpen={isOpen}
			title="Discard draft?"
			description="Your event has unsaved changes. Are you sure you want to discard them?"
			confirmLabel="Discard"
			cancelLabel="Keep editing"
			destructive
			onConfirm={onDiscard}
			onCancel={onKeep}
		/>
	);
}
