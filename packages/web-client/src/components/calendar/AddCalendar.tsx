/**
 * "Add calendar" on the calendar's own screen: the ways in, and the panel that
 * holds the subscribe form over the calendar. Adding ends on the calendar
 * itself, so the new one and its events are what says that it worked.
 */
import { Button, cn, SidebarItem, SidePanel } from "@remit/ui";
import { CalendarPlus } from "@remit/ui/icons";
import { useTranslation } from "react-i18next";
import { selectCalendarIds, useCalendars } from "../../hooks/calendar";
import { useCalendarSubscriptions } from "../../hooks/calendar/useCalendarSubscriptions";
import { useIsDesktop } from "../../hooks/useMediaQuery";
import {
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
	const { collections, isLoading } = useCalendars();
	if (isLoading) return null;
	const iconOnly =
		isPhone && collections.some(({ source }) => source === "Subscribed");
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

export function AddCalendarPanel() {
	const { label } = useAddCalendar();
	const setOpenPanel = useSetOpenPanel();
	return (
		<SidePanel
			open={useOpenPanel() === "add-calendar"}
			onClose={() => setOpenPanel(undefined)}
			title={label}
		>
			<AddCalendarForm />
		</SidePanel>
	);
}

function AddCalendarForm() {
	const isDesktop = useIsDesktop();
	const { calendarIds } = useCalendarAddress();
	const { setCalendarIds } = useCalendarNavigation();
	const setOpenPanel = useSetOpenPanel();
	const { calendars } = useCalendars();
	const { subscribe, isSubscribing, subscribeError } =
		useCalendarSubscriptions();
	return (
		<CalendarSubscribeForm
			isBusy={isSubscribing}
			error={subscribeError}
			onSubscribe={(request) =>
				subscribe(request, (calendarId) => {
					// Where only some calendars are ticked, the new one joins them.
					if (calendarIds.length > 0)
						setCalendarIds([
							...selectCalendarIds(calendars, calendarIds),
							calendarId,
						]);
					// Without a sidebar the list of calendars is a sheet.
					setOpenPanel(isDesktop ? undefined : "nav");
				})
			}
		/>
	);
}
