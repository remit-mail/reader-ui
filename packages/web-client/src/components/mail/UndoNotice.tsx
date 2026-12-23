import { UndoLine } from "@remit/ui";
import {
	createContext,
	type ReactNode,
	type RefObject,
	useCallback,
	useContext,
	useEffect,
	useLayoutEffect,
	useMemo,
	useState,
} from "react";
import { useIsDesktop } from "../../hooks/useMediaQuery";
import { useErrorBanners } from "../ui/error-banner-context";

export interface UndoOffer {
	title: string;
	/** Absent while the undo runs. */
	undo?: () => void;
}

interface UndoLineSlot {
	line: ReactNode;
	/** A bar takes the line for as long as it is on screen. */
	claim: () => () => void;
}

const UndoLineContext = createContext<UndoLineSlot | undefined>(undefined);

/**
 * The undo line for the `notice` of a phone's bar. While a bar has it, the line
 * shows nowhere else.
 */
export const useUndoLine = (): ReactNode => {
	const slot = useContext(UndoLineContext);
	if (!slot) throw new Error("useUndoLine must be used within an UndoNotice");
	const { line, claim } = slot;
	useLayoutEffect(claim, [claim]);
	return line;
};

/**
 * The one undo notice: a line on the bar where one pane fills the screen, and an
 * entry in the page's banner on desktop. On a phone screen whose bar doesn't take
 * the line, it floats just above that bar.
 */
export const UndoNotice = ({
	offer,
	onClose,
	bannerRef,
	children,
}: {
	offer: UndoOffer | undefined;
	onClose: () => void;
	/** Gets the id of the banner entry, for news that belongs below it. */
	bannerRef: RefObject<string | undefined>;
	children: ReactNode;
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

	const [bars, setBars] = useState(0);
	const claim = useCallback(() => {
		setBars((held) => held + 1);
		return () => setBars((held) => held - 1);
	}, []);
	// The time belongs to the offer, so the line keeps it from one bar to the next.
	const expiresAt = useMemo(() => offer && Date.now() + 10_000, [offer]);
	const line = !isDesktop && offer && expiresAt && (
		<UndoLine
			key={offer.title}
			title={offer.title}
			onUndo={offer.undo}
			onExpire={onClose}
			expiresAt={expiresAt}
		/>
	);
	return (
		<UndoLineContext.Provider value={{ line, claim }}>
			{line && bars === 0 && (
				// The right side leaves room for the round Compose button.
				<div className="fixed right-22 bottom-[calc(5rem+env(safe-area-inset-bottom,0px))] left-4 z-[60]">
					{line}
				</div>
			)}
			{children}
		</UndoLineContext.Provider>
	);
};
