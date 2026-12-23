import {
	AppShell,
	AppSidebar,
	Button,
	Calendar,
	type CalendarDescriptor,
	type CalendarEventData,
	CalendarList,
	CalendarSidePane,
	CalendarView,
	CalendarViewContent,
	CalendarViewToolbar,
	calendarLocale,
	cn,
	DESKTOP_MEDIA_QUERY,
	isoWeek,
	SidebarItem,
	SidePanel,
	TabBar,
	useCalendarChip,
	useMatchMedia,
} from "@remit/ui";
import {
	CalendarDays,
	CalendarPlus,
	ChevronRight,
	Clock,
	Folder,
	Plus,
	Settings,
	TriangleAlert,
} from "@remit/ui/icons";
import { type ReactNode, useState } from "react";
import { createPortal } from "react-dom";
import { type Change, needsAnswer, shortly, waiting } from "./changes";
import { EventPopup } from "./EventPopup";
import {
	ALICE,
	DAY,
	dayOf,
	GOOGLE_CALENDARS,
	hoursOf,
	OWN,
	TOUCH,
	WEEK,
} from "./family";

const noop = () => undefined;

const CALENDARS = [OWN, ...GOOGLE_CALENDARS];
const CALENDARS_BEFORE = [OWN];
const COLORS = Object.fromEntries(
	CALENDARS.map(({ id, color }) => [id, color]),
);

/** The corner of an event says that Google doesn't have it like this. */
function Mark({ change }: { change: Change }) {
	const chip = useCalendarChip(change.event.id);
	if (!chip) return null;
	const Icon = needsAnswer(change) ? TriangleAlert : Clock;
	return createPortal(
		<Icon
			aria-label={shortly(change)}
			className={cn(
				"absolute end-1 top-1 size-3.5",
				needsAnswer(change) ? "text-warning" : "text-muted-foreground",
			)}
		/>,
		chip,
	);
}

function CalendarNav({
	calendars,
	touch,
}: {
	calendars: CalendarDescriptor[];
	touch: boolean;
}) {
	const [visible, setVisible] = useState(
		() => new Set(calendars.map(({ id }) => id)),
	);
	const show = (ids: string[], shown: boolean) =>
		setVisible((now) => {
			const next = new Set(now);
			for (const id of ids) shown ? next.add(id) : next.delete(id);
			return next;
		});
	return (
		<CalendarSidePane
			month={
				<Calendar
					mode="single"
					className="w-full bg-transparent p-0"
					classNames={{ root: "w-full" }}
					locale={calendarLocale}
					ISOWeek
					defaultMonth={new Date(`${DAY}T00:00:00`)}
					selected={new Date(`${DAY}T00:00:00`)}
				/>
			}
			calendars={
				<>
					<CalendarList
						calendars={calendars}
						visible={visible}
						touch={touch}
						onToggle={(id) => show([id], !visible.has(id))}
						onToggleAccount={(accountId, shown) =>
							show(
								calendars
									.filter((calendar) => calendar.accountId === accountId)
									.map(({ id }) => id),
								shown,
							)
						}
					/>
					<SidebarItem
						icon={<CalendarPlus aria-hidden="true" />}
						label="Add calendar"
						render={
							<button type="button" className="min-h-11 desktop:min-h-0" />
						}
					/>
				</>
			}
		/>
	);
}

export interface CalendarPageProps {
	events?: CalendarEventData[];
	changes?: Change[];
	/** False before the first sign-in with Google. */
	connected?: boolean;
	/** Google ended the sign-in, so nothing comes in or goes out. */
	signInEnded?: boolean;
	/** What is open over the calendar. */
	open?: "calendars" | "changes" | { eventId: string };
	children?: ReactNode;
}

const answers = (count: number): string =>
	count === 1
		? "1 change needs your answer"
		: `${count} changes need your answer`;

/** The app's calendar with the parts that Google adds to it. */
export function CalendarPage({
	events: own = [],
	changes: first = [],
	connected = true,
	signInEnded = false,
	open: opened,
	children,
}: CalendarPageProps) {
	const isDesktop = useMatchMedia(DESKTOP_MEDIA_QUERY);
	const calendars = connected ? CALENDARS : CALENDARS_BEFORE;
	const [changes, setChanges] = useState(first);
	const [events, setEvents] = useState(() => [
		...WEEK,
		...own.filter(({ id }) => !first.some(({ event }) => event.id === id)),
		...first.map(({ event }) => event),
	]);
	const [open, setOpen] = useState(opened);
	const [ended, setEnded] = useState(signInEnded);

	const asking = changes.filter(needsAnswer);
	const openId = typeof open === "object" ? open.eventId : "";
	const openEvent = events.find(({ id }) => id === openId);
	const openChange = changes.find(({ event }) => event.id === openId);

	const answer = (change: Change, given: "keep" | "drop") => {
		const { mine, gone } = change;
		const id = change.event.id;
		const others = changes.filter((one) => one !== change);
		if (gone === given) {
			setEvents((now) => now.filter((event) => event.id !== id));
			setOpen(undefined);
		}
		if (gone === given || given === "drop") return setChanges(others);
		const event = { ...change.event, ...mine };
		setEvents((now) => now.map((one) => (one.id === id ? event : one)));
		setChanges([...others, { ...waiting, event }]);
	};

	return (
		<div className="h-dvh">
			<AppShell
				sidebar={
					isDesktop && (
						<AppSidebar
							items={[
								{ id: "mail", label: "Mail", href: "#mail" },
								{ id: "calendar", label: "Calendar", href: "#calendar" },
							]}
							active="calendar"
							onNavigate={noop}
							places={<CalendarNav calendars={calendars} touch={false} />}
							footer={
								<SidebarItem
									icon={<Settings aria-hidden="true" />}
									label="Settings"
									render={<button type="button" />}
								/>
							}
						/>
					)
				}
				topBar={
					isDesktop && (
						<Button className="ml-auto">
							<Plus />
							New event
						</Button>
					)
				}
				tabBar={
					!isDesktop && (
						<TabBar
							tabs={[
								{ label: "Mail", icon: Folder, onClick: noop },
								{ label: "Calendar", icon: CalendarDays, current: true },
							]}
							action={{ label: "New event", icon: Plus, onClick: noop }}
							className=""
						/>
					)
				}
			>
				<div className="flex h-full flex-col overflow-hidden bg-background pb-[var(--app-tab-bar,0px)] desktop:rounded-tl-xl">
					<CalendarView
						className="isolate min-h-0 flex-1 bg-background text-foreground"
						view={isDesktop ? "week" : "day"}
						date={DAY}
						timeZone="Europe/Amsterdam"
						events={events.filter(({ calendarId }) =>
							calendars.some(({ id }) => id === calendarId),
						)}
						colorByCalendarId={COLORS}
						calendars={calendars}
						selectedId={openId}
						onSelectEvent={(eventId) => setOpen({ eventId })}
					>
						<CalendarViewToolbar
							weekNumber={isoWeek(DAY)}
							onPrev={noop}
							onNext={noop}
							onToday={noop}
							touch={!isDesktop}
							sidePane={
								isDesktop
									? undefined
									: {
											open: open === "calendars",
											onToggle: () => setOpen("calendars"),
										}
							}
							trailing={
								!isDesktop && (
									<Button
										variant="ghost"
										className="-my-2 h-11 min-w-11"
										aria-label="Add calendar"
									>
										<CalendarPlus />
									</Button>
								)
							}
						/>
						<CalendarViewContent />
						{changes.map((change) => (
							<Mark key={change.event.id} change={change} />
						))}
						{openEvent && (
							<EventPopup
								key={openEvent.id}
								event={openEvent}
								calendar={
									CALENDARS.find(({ id }) => id === openEvent.calendarId) ?? OWN
								}
								change={openChange}
								onAnswer={(given) => openChange && answer(openChange, given)}
								onSignIn={ended ? () => setEnded(false) : undefined}
								onClose={() => setOpen(undefined)}
							/>
						)}
					</CalendarView>
					{(ended || asking.length > 0) && (
						<div className="shrink-0 border-t border-border px-3 py-1">
							{ended && (
								<div className="flex w-full items-center gap-2 text-sm">
									<TriangleAlert
										aria-hidden="true"
										className="size-4 shrink-0 text-warning"
									/>
									<span className="min-w-0 flex-1 wrap-anywhere desktop:flex-none">
										Google ended the sign-in for {ALICE}.
									</span>
									<Button
										variant="secondary"
										className={TOUCH}
										onClick={() => setEnded(false)}
									>
										Sign in again
									</Button>
								</div>
							)}
							{asking.length > 0 && (
								<Button
									variant="ghost"
									className="-mx-2.5 h-11 w-[calc(100%+1.25rem)] justify-start desktop:h-8 desktop:w-auto"
									onClick={() =>
										setOpen(
											asking.length === 1 && asking[0]
												? { eventId: asking[0].event.id }
												: "changes",
										)
									}
								>
									<TriangleAlert className="text-warning" />
									{answers(asking.length)}
									<ChevronRight className="ml-auto desktop:ml-0" />
								</Button>
							)}
						</div>
					)}
				</div>
			</AppShell>
			<SidePanel
				open={open === "calendars" && !isDesktop}
				onClose={() => setOpen(undefined)}
				title="Calendars"
				phone="sheet"
			>
				<CalendarNav calendars={calendars} touch />
			</SidePanel>
			<SidePanel
				open={open === "changes"}
				onClose={() => setOpen(undefined)}
				title={answers(asking.length)}
				phone="sheet"
			>
				<ul className="divide-y divide-border">
					{asking.map((change) => (
						<li key={change.event.id}>
							<button
								type="button"
								className="-mx-2 flex min-h-11 w-[calc(100%+1rem)] items-center gap-3 rounded-md px-2 py-3 text-left text-sm outline-none hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring"
								onClick={() => setOpen({ eventId: change.event.id })}
							>
								<span className="min-w-0 flex-1">
									<span className="block font-medium">
										{change.event.title}
									</span>
									<span className="block text-muted-foreground">
										{dayOf(change.event)}, {hoursOf(change.event)}
									</span>
									<span className="block text-muted-foreground">
										{shortly(change)}
									</span>
								</span>
								<ChevronRight className="size-4 shrink-0 text-muted-foreground" />
							</button>
						</li>
					))}
				</ul>
			</SidePanel>
			{children}
		</div>
	);
}
