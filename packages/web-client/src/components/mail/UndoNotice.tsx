import { PageBanner } from "@remit/ui";

export interface UndoOffer {
	title: string;
	/** Absent while the undo runs. */
	undo?: () => void;
}

/** The one undo notice. Where it sits on the page is decided here. */
export const UndoNotice = ({
	offer,
	onDismiss,
}: {
	offer: UndoOffer | undefined;
	onDismiss: () => void;
}) => (
	<PageBanner
		entries={
			offer
				? [
						{
							id: "undo",
							severity: "info",
							title: offer.title,
							action: offer.undo && {
								kind: "button",
								label: "Undo",
								onClick: offer.undo,
							},
						},
					]
				: []
		}
		onDismiss={onDismiss}
	/>
);
