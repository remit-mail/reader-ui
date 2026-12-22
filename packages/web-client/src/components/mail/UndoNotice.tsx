import { PageBanner, UndoLine } from "@remit/ui";
import { useIsDesktop } from "../../hooks/useMediaQuery";

export interface UndoOffer {
	title: string;
	/** Absent while the undo runs. */
	undo?: () => void;
}

/**
 * The one undo notice: a line above the bar where one pane fills the screen,
 * and the page's banner on desktop.
 */
export const UndoNotice = ({
	offer,
	onClose,
}: {
	offer: UndoOffer | undefined;
	onClose: () => void;
}) => {
	const isDesktop = useIsDesktop();
	if (!offer) return null;
	const { title, undo } = offer;
	if (!isDesktop)
		return (
			<UndoLine key={title} title={title} onUndo={undo} onExpire={onClose} />
		);
	return (
		<PageBanner
			entries={[
				{
					id: "undo",
					severity: "info",
					title,
					action: undo && { kind: "button", label: "Undo", onClick: undo },
				},
			]}
			onDismiss={onClose}
		/>
	);
};
