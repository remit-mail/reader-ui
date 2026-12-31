import {
	Button,
	Calendar,
	type CalendarColorId,
	type CalendarDescriptor,
	type CalendarEventData,
	CalendarList,
	CalendarSidePane,
	CalendarView,
	CalendarViewContent,
	CalendarViewToolbar,
	calendarLocale,
	DrawerRow,
	PhoneBar,
} from "@remit/ui";
import {
	CalendarDays,
	CalendarPlus,
	Folder,
	Plus,
	Settings,
} from "@remit/ui/icons";
import { useState } from "react";
import { PERSONAL, WORK } from "./made-up";
import { nothing, PhoneScreen } from "./PhoneScreen";

export const DAY = "2026-06-10";

const calendar = (
	id: string,
	accountId: string,
	name: string,
	color: CalendarColorId,
): CalendarDescriptor => ({
	id,
	accountId,
	accountLabel: accountId,
	name,
	color,
});

const CALENDARS = [
	calendar("personal", PERSONAL, "Personal", "cal-1"),
	calendar("family", PERSONAL, "Family", "cal-3"),
	calendar("garden", PERSONAL, "Garden club", "cal-2"),
	calendar("school", PERSONAL, "School holidays", "cal-5"),
	calendar("work", WORK, "Work", "cal-4"),
	calendar("team", WORK, "Team", "cal-6"),
];

const COLORS = Object.fromEntries(
	CALENDARS.map(({ id, color }) => [id, color]),
);

const event = (
	title: string,
	calendarId: string,
	from: string,
	to: string,
): CalendarEventData => ({
	id: title,
	calendarId,
	title,
	start: `${DAY}T${from}:00Z`,
	end: `${DAY}T${to}:00Z`,
	allDay: false,
	location: "",
	notes: "",
	attendees: [],
	myRsvp: "accepted",
	threadId: "",
	threadSubject: "",
	timeZone: "UTC",
	zoneCertainty: "explicit",
	recurrenceRule: "",
	seriesId: "",
	seriesException: false,
	status: "confirmed",
});

const EVENTS = [
	event("Stand-up", "team", "09:00", "09:30"),
	event("Collect the booklets", "personal", "10:30", "11:30"),
	event("Lunch with Grace", "personal", "12:30", "13:30"),
	event("Plan the seed swap", "garden", "15:00", "16:00"),
];

export interface CalendarsProps {
	/** What the bar pulls up: the list, or the small month with the list under it. */
	way: "list" | "month-and-list";
	open?: boolean;
}

/** The calendar on a phone, with its list of calendars in the bar's drawer. */
export function Calendars({ way, open: startsOpen = false }: CalendarsProps) {
	const [open, setOpen] = useState(startsOpen);
	const [visible, setVisible] = useState(
		() => new Set(CALENDARS.map(({ id }) => id)),
	);
	const set = (ids: string[], on: boolean) => {
		const next = new Set(visible);
		for (const id of ids) {
			if (on) next.add(id);
			else next.delete(id);
		}
		setVisible(next);
	};
	const list = (
		<>
			<CalendarList
				calendars={CALENDARS}
				visible={visible}
				touch
				onToggle={(id) => set([id], !visible.has(id))}
				onToggleAccount={(accountId, on) =>
					set(
						CALENDARS.filter((one) => one.accountId === accountId).map(
							({ id }) => id,
						),
						on,
					)
				}
			/>
			<DrawerRow
				icon={<CalendarPlus />}
				label="Add calendar"
				onClick={nothing}
			/>
		</>
	);
	const withMonth = (
		<CalendarSidePane
			month={
				<Calendar
					mode="single"
					ISOWeek
					showWeekNumber
					locale={calendarLocale}
					defaultMonth={new Date(`${DAY}T00:00:00`)}
					selected={new Date(`${DAY}T00:00:00`)}
					className="w-full bg-transparent p-0"
					classNames={{
						root: "w-full",
						week_number:
							"flex items-center text-[0.8rem] text-muted-foreground select-none",
					}}
				/>
			}
			calendars={list}
		/>
	);
	return (
		<PhoneScreen
			bar={
				<PhoneBar
					label="Main"
					tabs={[
						{ label: "Mail", icon: Folder, onClick: nothing },
						{
							label: "Calendar",
							icon: CalendarDays,
							current: true,
							opens: true,
						},
					]}
					action={{ label: "New event", icon: Plus, onClick: nothing }}
					drawer={{
						title: "Calendars",
						open,
						onOpenChange: setOpen,
						actions: (
							<Button
								variant="ghost"
								size="icon"
								aria-label="Settings"
								className="size-11 [&_svg]:size-5"
							>
								<Settings />
							</Button>
						),
						children: way === "list" ? list : withMonth,
					}}
				/>
			}
		>
			<CalendarView
				className="isolate h-full bg-background pb-[var(--app-tab-bar,0px)] text-foreground"
				view="day"
				views={["day", "month", "agenda"]}
				phone
				date={DAY}
				timeZone="UTC"
				events={EVENTS.filter(({ calendarId }) => visible.has(calendarId))}
				colorByCalendarId={COLORS}
				calendars={CALENDARS}
				onSelectEvent={nothing}
				onChangeView={nothing}
			>
				<CalendarViewToolbar
					weekNumber={24}
					onPrev={nothing}
					onNext={nothing}
					onToday={nothing}
					touch
					trailing={
						<Button
							variant="ghost"
							aria-label="Add calendar"
							className="-my-2 h-11 min-w-11"
						>
							<CalendarPlus />
						</Button>
					}
				/>
				<div className="flex min-h-0 flex-1 flex-col">
					<CalendarViewContent />
				</div>
			</CalendarView>
		</PhoneScreen>
	);
}
