/**
 * "Add calendar" on the calendar's own screen: the ways in, and the panel that
 * holds the subscribe form over the calendar. Adding ends on the calendar
 * itself, so the new one and its events are what says that it worked.
 */
import { Button, cn, SidebarItem, SidePanel } from "@remit/ui";
import { CalendarPlus } from "@remit/ui/icons";
import { useEffect, useEffectEvent, useRef } from "react";
import { useTranslation } from "react-i18next";
import { selectCalendarIds, useCalendars } from "../../hooks/calendar";
import { useAddCalendarAttempt } from "../../hooks/calendar/useAddCalendarAttempt";
import { useHoldUpdates } from "../../hooks/useHoldUpdates";
import { useIsDesktop } from "../../hooks/useMediaQuery";
import {
	useBackClosesPanel,
	useCalendarAddress,
	useCalendarNavigation,
	useOpenPanel,
	useSetOpenPanel,
} from "../../routing";
import { CalendarSubscribeForm } from "../settings/CalendarSubscribeForm";
import { useErrorBanners } from "../ui/error-banner-context";

function useAddCalendar() {
	const { t } = useTranslation("common", { useSuspense: false });
	const setOpenPanel = useSetOpenPanel();
	const { isListed, collections } = useCalendars();
	return {
		label: t("addCalendar.title", "Add calendar"),
		/** A new calendar joins the list, so the list comes first. */
		isListed,
		hasAdded: collections.some(({ source }) => source === "Subscribed"),
		open: () => setOpenPanel("add-calendar"),
	};
}

/** The form lies over the calendar. An address can ask for it before the calendars are there. */
export function useIsAddingCalendar(): boolean {
	const { isListed } = useCalendars();
	return useOpenPanel() === "add-calendar" && isListed;
}

/** Under the list of calendars, and an icon in the folded sidebar. */
export function AddCalendarItem() {
	const { label, isListed, open } = useAddCalendar();
	return (
		<SidebarItem
			icon={<CalendarPlus aria-hidden="true" />}
			label={label}
			render={
				<button
					type="button"
					className="min-h-11 disabled:opacity-50 desktop:min-h-0"
					disabled={!isListed}
					onClick={open}
				/>
			}
		/>
	);
}

/**
 * In the toolbar where no sidebar shows the calendars. On a phone it is an icon
 * once a calendar was added. Its place is there from the start, so the calendar
 * under the toolbar doesn't move.
 */
export function AddCalendarButton({ isPhone }: { isPhone: boolean }) {
	const { label, isListed, hasAdded, open } = useAddCalendar();
	return (
		<Button
			variant="ghost"
			className={cn(
				"h-11 min-w-11",
				isPhone && "-my-2",
				isPhone && !hasAdded && "invisible",
			)}
			aria-label={isPhone ? label : undefined}
			disabled={!isListed}
			onClick={open}
		>
			<CalendarPlus />
			{!isPhone && label}
		</Button>
	);
}

/** On a phone, in words above the calendar until one was added. */
export function AddCalendarLine() {
	const { label, isListed, hasAdded, open } = useAddCalendar();
	if (!isListed || hasAdded) return null;
	return (
		<Button
			variant="ghost"
			className="mx-2 h-11 shrink-0 justify-start"
			onClick={open}
		>
			<CalendarPlus />
			{label}
		</Button>
	);
}

export interface AddCalendarPanelProps {
	/** Something else is open that an outcome would interrupt. */
	isBusyElsewhere: boolean;
	/** Without a sidebar, the sheet with the calendars shows this one. */
	onAdded: (calendarId: string) => void;
}

/**
 * The form in its panel. It can be closed while the address is still being
 * read: a refusal then opens it again, once, and a new calendar is ticked all
 * the same.
 */
export function AddCalendarPanel({
	isBusyElsewhere,
	onAdded,
}: AddCalendarPanelProps) {
	const { t } = useTranslation("common", { useSuspense: false });
	const { label } = useAddCalendar();
	const isDesktop = useIsDesktop();
	const asked = useOpenPanel() === "add-calendar";
	const setOpenPanel = useSetOpenPanel();
	const { calendarIds } = useCalendarAddress();
	const { setCalendarIds } = useCalendarNavigation();
	const { calendars } = useCalendars();
	const isOpen = useIsAddingCalendar();
	const { subscribe, attempt, forget, isUnread } =
		useAddCalendarAttempt(isOpen);
	const topRef = useRef<HTMLDivElement>(null);
	useHoldUpdates(attempt !== undefined);

	// A press meant for the calendar can land on a form that just opened by itself.
	const close = () => {
		if (!isUnread()) setOpenPanel(undefined);
	};
	useBackClosesPanel(isOpen && !isDesktop, close);

	// One notice at a time, and the app's banner goes first.
	const { errors } = useErrorBanners();
	const waits =
		!isOpen &&
		(isBusyElsewhere || (attempt?.status === "error" && errors.length > 0));
	const outcome = waits ? undefined : attempt?.status;
	const tell = useEffectEvent(() => {
		if (outcome === "error" && !asked && isUnread())
			setOpenPanel("add-calendar");
		if (outcome !== "success" || !attempt?.data) return;
		const { calendarId } = attempt.data;
		forget();
		// Where only some calendars are ticked, the new one joins them.
		if (calendarIds.length > 0)
			setCalendarIds([
				...selectCalendarIds(calendars, calendarIds),
				calendarId,
			]);
		if (!isOpen) return;
		onAdded(calendarId);
		// Without a sidebar the list of calendars is a sheet.
		setOpenPanel(isDesktop ? undefined : "nav");
	});
	// biome-ignore lint/correctness/useExhaustiveDependencies: an outcome is told once, when it comes
	useEffect(() => tell(), [outcome]);

	// A field that takes the focus raises a phone's keyboard, and a form that opens
	// by itself would get the keys meant for the calendar. There the form itself does.
	const focusesTop = !isDesktop || attempt?.status === "error";
	return (
		<SidePanel
			open={isOpen}
			onClose={close}
			title={label}
			// The title and Close stay in view while the form scrolls to a refusal.
			fill
			initialFocus={focusesTop ? topRef : undefined}
		>
			<div
				ref={topRef}
				tabIndex={-1}
				className="min-h-0 flex-1 overflow-y-auto px-6 pb-6 outline-none"
			>
				<CalendarSubscribeForm
					isBusy={attempt?.status === "pending"}
					error={attempt?.error}
					submitLabel={label}
					busyLabel={t("addCalendar.busy", "Adding…")}
					onSubscribe={subscribe}
				/>
			</div>
		</SidePanel>
	);
}
