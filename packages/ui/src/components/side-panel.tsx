import { Dialog } from "@base-ui/react/dialog";
import {
	type ComponentType,
	createContext,
	type ReactNode,
	type RefObject,
	useContext,
	useRef,
	useState,
} from "react";
import { createPortal } from "react-dom";
import { cn } from "../lib/cn.js";
import { DESKTOP_MEDIA_QUERY } from "../lib/layout-breakpoints.js";
import { type OverlayAnswers, useOverlayScope } from "../lib/overlay-scope.js";
import { useMatchMedia } from "../lib/use-match-media.js";
import { ABOVE_SHEET, NoticePlace } from "./notice-place.js";
import { RightPanel } from "./shell/RightPanel.js";
import { Sheet } from "./shell/Sheet.js";

const CONTROLS =
	'a[href], button, input, select, textarea, iframe, [tabindex], [contenteditable]:not([contenteditable="false"])';

/** The first control inside `container` that Tab would reach. */
function firstControl(container: HTMLElement): HTMLElement | undefined {
	return [...container.querySelectorAll<HTMLElement>(CONTROLS)].find(
		(control) => {
			if (Number(control.getAttribute("tabindex") ?? 0) < 0) return false;
			if (control.matches(":disabled")) return false;
			if (control.closest("[inert], [hidden], [aria-hidden='true']"))
				return false;
			const { display, visibility } = getComputedStyle(control);
			return display !== "none" && visibility !== "hidden";
		},
	);
}

/**
 * What the app mounts in a panel that fills a phone's screen like a page, so
 * the browser's Back closes it. The router is the app's, so the answer is too.
 */
export const PanelBack = createContext<
	ComponentType<{ onClose: () => void }> | undefined
>(undefined);

export interface SidePanelProps {
	open: boolean;
	onClose: () => void;
	title: string;
	description?: string;
	width?: "third" | "two-thirds";
	/** A phone shows a full page, or a sheet for something brief. */
	phone?: "page" | "sheet";
	/** The panel has an address of its own, so Back leaves it already. */
	isPlace?: boolean;
	/** The content scrolls itself and reaches the panel's edges. */
	fill?: boolean;
	/**
	 * What takes the focus first. Without it that is the panel's first control,
	 * or a phone sheet itself, which raises no keyboard.
	 */
	initialFocus?: RefObject<HTMLElement | null>;
	/**
	 * Shortcuts the panel keeps serving besides Escape: the key that opened it
	 * closes it. Every other key stays with the page behind.
	 */
	answers?: OverlayAnswers;
	/** Actions that stay in view at the foot of the panel. */
	footer?: ReactNode;
	children?: ReactNode;
}

/**
 * Fabric's right-hand panel over the page that opened it: an edit or a question
 * the page waits for. It holds the focus and the keyboard while it is open, so
 * it does not collapse, and only one can be in front.
 */
export function SidePanel({
	open,
	phone,
	isPlace = false,
	...panel
}: SidePanelProps) {
	const desktop = useMatchMedia(DESKTOP_MEDIA_QUERY);
	const Back = useContext(PanelBack);
	if (phone === "sheet" && !desktop)
		return <PhoneSheet open={open} {...panel} />;
	if (!open) return null;
	return (
		<>
			{Back && !desktop && !isPlace && <Back onClose={panel.onClose} />}
			<OpenPanel {...panel} />
		</>
	);
}

type PhoneSheetProps = Omit<SidePanelProps, "phone" | "isPlace">;

/**
 * A sheet is in the page from its opening until it has slid out. Each opening
 * mounts it anew, so it lands on top of whatever else is open by then.
 */
function PhoneSheet(panel: PhoneSheetProps) {
	const [present, setPresent] = useState(panel.open);
	if (panel.open && !present) setPresent(true);
	return present ? (
		<PresentSheet {...panel} onClosed={() => setPresent(false)} />
	) : null;
}

function PresentSheet({
	onClosed,
	...panel
}: PhoneSheetProps & { onClosed: () => void }) {
	const { open, onClose, answers } = panel;
	// The caller may drop the content as it closes the sheet, which still shows
	// it while it slides out.
	const shown = useRef(panel);
	if (open) shown.current = panel;
	const { title, description, initialFocus, footer, children } = shown.current;
	useOverlayScope({
		id: "side-panel",
		open,
		answers: { back: onClose, ...answers },
	});

	return createPortal(
		// Shorter while it holds a notice, which sits above it.
		<div className="pointer-events-none fixed inset-0 z-50 has-[[data-notice-place]:not(:empty)]:**:[[role=dialog]]:max-h-[65%]">
			<Sheet
				title={title}
				open={open}
				onClose={onClose}
				onClosed={onClosed}
				initialFocus={initialFocus}
				actions={<NoticePlace className={ABOVE_SHEET} />}
			>
				<div className="flex flex-col gap-4 px-2">
					{description && (
						<p className="text-sm text-muted-foreground">{description}</p>
					)}
					{children}
					{footer && <div className="flex flex-wrap gap-2">{footer}</div>}
				</div>
			</Sheet>
		</div>,
		document.body,
	);
}

function OpenPanel({
	onClose,
	title,
	description,
	width,
	fill = false,
	initialFocus,
	answers,
	footer,
	children,
}: Omit<PhoneSheetProps, "open">) {
	const contentRef = useRef<HTMLDivElement>(null);
	const panelRef = useRef<HTMLDivElement>(null);
	useOverlayScope({
		id: "side-panel",
		open: true,
		answers: { back: onClose, ...answers },
	});

	return (
		<Dialog.Root open modal="trap-focus" disablePointerDismissal>
			<Dialog.Portal>
				<Dialog.Popup
					ref={panelRef}
					aria-label={title}
					aria-modal="true"
					initialFocus={() =>
						initialFocus?.current ??
						(contentRef.current && firstControl(contentRef.current)) ??
						panelRef.current
					}
					className="safe-area-frame fixed inset-0 z-50 flex outline-none max-[28rem]:bg-card"
				>
					{/* Close takes a thumb on a phone, and looks the same. */}
					<div className="@container relative flex-1 wrap-break-word [&_aside>header>button]:-m-1.5 [&_aside>header>button]:size-11 desktop:[&_aside>header>button]:m-0 desktop:[&_aside>header>button]:size-8">
						<RightPanel
							title={title}
							description={description}
							width={width}
							collapsible={false}
							onClose={onClose}
						>
							<div
								ref={contentRef}
								className={cn(
									"flex flex-1 flex-col",
									fill ? "-mx-6 -mb-6 min-h-0 overflow-hidden" : "gap-4",
								)}
							>
								{/* First in the page, so a place that the content holds comes before it. */}
								{fill && <NoticePlace className="order-last" />}
								{children}
								{footer ? (
									<div className="sticky -bottom-6 -mx-6 mt-auto -mb-6 flex flex-wrap gap-2 bg-card px-6 py-4">
										<NoticePlace className="-mx-6 basis-[calc(100%+3rem)]" />
										{footer}
									</div>
								) : (
									!fill && <NoticePlace inScroller className="bg-card" />
								)}
							</div>
						</RightPanel>
					</div>
				</Dialog.Popup>
			</Dialog.Portal>
		</Dialog.Root>
	);
}
