import { UndoLine } from "@remit/ui";
import { type RefObject, useEffect } from "react";
import { useIsDesktop } from "../../hooks/useMediaQuery";
import { useErrorBanners } from "../ui/error-banner-context";

export interface UndoOffer {
	title: string;
	/** Absent while the undo runs. */
	undo?: () => void;
}

/**
 * The one undo notice: a line above the bar where one pane fills the screen,
 * and an entry in the page's banner on desktop.
 */
export const UndoNotice = ({
	offer,
	onClose,
	bannerRef,
}: {
	offer: UndoOffer | undefined;
	onClose: () => void;
	/** Gets the id of the banner entry, for news that belongs below it. */
	bannerRef: RefObject<string | undefined>;
}) => {
	const isDesktop = useIsDesktop();
	const { pushError, dismissError } = useErrorBanners();
	useEffect(() => {
		if (!isDesktop || !offer) return;
		const { title, undo } = offer;
		const id = pushError({
			severity: "info",
			title,
			action: undo && { kind: "button", label: "Undo", onClick: undo },
			onDismiss: onClose,
		});
		bannerRef.current = id;
		return () => dismissError(id);
	}, [isDesktop, offer, onClose, bannerRef, pushError, dismissError]);
	if (isDesktop || !offer) return null;
	const { title, undo } = offer;
	return (
		<UndoLine key={title} title={title} onUndo={undo} onExpire={onClose} />
	);
};
