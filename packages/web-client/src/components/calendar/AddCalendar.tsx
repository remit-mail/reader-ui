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
	readCalendarAdded,
	writeCalendarAdded,
} from "../../lib/calendar-added";
import {
	useBackClosesPanel,
	useCalendarAddress,
	useCalendarNavigation,
	useOpenPanel,
	useSetOpenPanel,
} from "../../routing";
import { CalendarSubscribeForm } from "../settings/CalendarSubscribeForm";

function useAddCalendar() {
	const { t } = useTranslation("common", { useSuspense: false });
	const setOpenPanel = useSetOpenPanel();
	return {
		label: t("addCalendar.title", "Add calendar"),
		open: () => setOpenPanel("add-calendar"),
	};
}

/** Under the list of calendars, and an icon in the folded sidebar. */
export function AddCalendarItem() {
	const { label, open } = useAddCalendar();
	return (
		<SidebarItem
			icon={<CalendarPlus aria-hidden="true" />}
			label={label}
			render={
				<button
					type="button"
					className="min-h-11 desktop:min-h-0"
					onClick={open}
				/>
			}
		/>
	);
}

/**
 * In the toolbar where no sidebar shows the calendars. On a phone it takes a
 * line in words until a calendar was added, and is an icon from then on.
 */
export function AddCalendarButton({ isPhone }: { isPhone: boolean }) {
	const { label, open } = useAddCalendar();
	const { collections } = useCalendars();
	const isLoaded = collections.length > 0;
	const hasAdded = isLoaded
		? collections.some(({ source }) => source === "Subscribed")
		: readCalendarAdded();
	useEffect(() => {
		if (isLoaded) writeCalendarAdded(hasAdded);
	}, [isLoaded, hasAdded]);
	const iconOnly = isPhone && hasAdded;
	return (
		<Button
			variant="ghost"
			className={cn(
				"h-11 min-w-11",
				isPhone && (iconOnly ? "-my-2" : "basis-full justify-start"),
			)}
			aria-label={iconOnly ? label : undefined}
			onClick={open}
		>
			<CalendarPlus />
			{!iconOnly && label}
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
 * read: a refusal then opens it again, and a new calendar is ticked all the same.
 */
export function AddCalendarPanel({
	isBusyElsewhere,
	onAdded,
}: AddCalendarPanelProps) {
	const { t } = useTranslation("common", { useSuspense: false });
	const { label } = useAddCalendar();
	const isDesktop = useIsDesktop();
	const isOpen = useOpenPanel() === "add-calendar";
	const setOpenPanel = useSetOpenPanel();
	const { calendarIds } = useCalendarAddress();
	const { setCalendarIds } = useCalendarNavigation();
	const { calendars } = useCalendars();
	const { subscribe, attempt, forget } = useAddCalendarAttempt();
	const topRef = useRef<HTMLDivElement>(null);
	const addressRef = useRef<HTMLInputElement>(null);
	useHoldUpdates(attempt !== undefined);

	const close = () => {
		if (attempt?.status !== "pending") forget();
		setOpenPanel(undefined);
	};
	useBackClosesPanel(isOpen && !isDesktop, close);

	const outcome = isBusyElsewhere && !isOpen ? undefined : attempt?.status;
	const tell = useEffectEvent(() => {
		if (outcome === "error" && !isOpen) setOpenPanel("add-calendar");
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

	// A field that takes the focus raises a phone's keyboard, so there the form
	// itself does. With a keyboard, a refusal starts at the address.
	const refused = attempt?.status === "error" ? addressRef : undefined;
	return (
		<SidePanel
			open={isOpen}
			onClose={close}
			title={label}
			initialFocus={isDesktop ? refused : topRef}
		>
			<div ref={topRef} tabIndex={-1} className="outline-none">
				<CalendarSubscribeForm
					addressRef={addressRef}
					typed={attempt?.variables?.body}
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
