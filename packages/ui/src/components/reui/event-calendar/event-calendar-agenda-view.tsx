"use client"

import { useMemo } from "react"
import {
  EventCalendarViewContext,
  useEventCalendar,
  useEventCalendarSelector,
  useEventCalendarSettings,
  useEventCalendarViewConfig,
} from "#components/reui/event-calendar/event-calendar"
import { formatDay } from "#components/reui/event-calendar/event-calendar-i18n"
import { EventCalendarEvent } from "#components/reui/event-calendar/event-calendar-event"
import {
  getDayKey,
  getRangeKey,
  toZoned,
  zonedStartOfDay,
} from "#components/reui/event-calendar/event-calendar-lib"
import type {
  EventCalendarDateRange,
  EventCalendarSegment,
} from "#components/reui/event-calendar/event-calendar-types"
import { IconStack } from "#components/reui/icon-stack"
import { mergeProps } from "@base-ui/react/merge-props"
import { useRender } from "@base-ui/react/use-render"
import { addDays, format } from "date-fns"

import { cn } from "#lib/cn"
import { ScrollArea } from "#components/ui/scroll-area"
import { CalendarIcon } from "#fabric-icons"

// The agenda window length is the agendaDayCount SETTING (the store derives
// visibleRange from it); a per-view prop here would silently disagree.
type EventCalendarAgendaViewProps = useRender.ComponentProps<"div">

function EventCalendarAgendaView({
  className,
  render,
  ...props
}: EventCalendarAgendaViewProps) {
  const instance = useEventCalendar()
  const settings = useEventCalendarSettings()
  const viewConfig = useEventCalendarViewConfig()
  const visibleRange = useEventCalendarSelector<
    unknown,
    EventCalendarDateRange
  >((state) => state.visibleRange, {
    isEqual: (a, b) => getRangeKey(a) === getRangeKey(b),
  })
  // The index rebuilds whenever the events change, so its identity is the
  // subscription. Read it here, not in render: React Compiler caches a bare
  // getIndex() on the stable `instance`, and an edit never repainted a row.
  const index = useEventCalendarSelector(() => instance.internals.getIndex())

  const days = useMemo(() => {
    const result: Date[] = []
    let cursor = zonedStartOfDay(visibleRange.start, settings.timeZone)
    while (cursor < visibleRange.end) {
      result.push(cursor)
      cursor = zonedStartOfDay(
        addDays(toZoned(cursor, settings.timeZone), 1),
        settings.timeZone
      )
    }
    return result
  }, [visibleRange, settings.timeZone])

  // One row per day with events, and one per run of days without any.
  const rows: { days: Date[]; items: EventCalendarSegment[] }[] = []
  for (const day of days) {
    const bucket = index.byDay.get(getDayKey(day, settings.timeZone))
    const items = [...(bucket?.allDay ?? []), ...(bucket?.timed ?? [])]
    const last = rows.at(-1)
    if (items.length === 0 && last?.items.length === 0) last.days.push(day)
    else rows.push({ days: [day], items })
  }

  const isToday = (day: Date) =>
    getDayKey(day, settings.timeZone) ===
    getDayKey(new Date(), settings.timeZone)

  // A caller that draws runs of empty days draws the run that is the whole range.
  const noEvents =
    !viewConfig.renderAgendaEmptyDays &&
    rows.every((row) => row.items.length === 0)

  const native = viewConfig.scrollbars === "native"

  const body = (
    <>
      {noEvents ? (
        <div
          data-slot="event-calendar-no-events"
          className={cn(
            "flex min-h-72 flex-col items-center justify-center gap-4 py-16",
            viewConfig.classNames?.noEvents
          )}
        >
          {viewConfig.renderNoEvents?.() ?? (
            <>
              <IconStack>
                <CalendarIcon className="size-5" aria-hidden="true" />
              </IconStack>
              <span className="text-muted-foreground text-sm">
                {settings.i18n.labels.noEvents}
              </span>
            </>
          )}
        </div>
      ) : (
        // Drop the very last row's bottom border so it does not double up with
        // the calendar container's own bottom border. Targets the last day
        // group's last child (its last agenda item); per-item `border-b` is
        // kept everywhere else, including each day's internal rows.
        <div className="flex flex-col [&>*:last-child>*:last-child]:border-b-0">
          {rows.map(({ days: run, items }) => {
            const day = run[0]
            if (items.length === 0) {
              const row = viewConfig.renderAgendaEmptyDays?.({ days: run })
              return (
                row && (
                  <div
                    key={day.getTime()}
                    data-slot="event-calendar-agenda-empty-days"
                  >
                    {row}
                  </div>
                )
              )
            }
            const zoned = toZoned(day, settings.timeZone)
            const weekday = format(zoned, "EEEE", { locale: settings.locale })
            const dayDate = formatDay(
              zoned,
              settings.i18n.formats.agendaDayHeader,
              { locale: settings.locale }
            )
            const defaultContent = (
              <>
                <span
                  className={cn(
                    "text-foreground font-semibold",
                    isToday(day) && "text-primary"
                  )}
                >
                  {weekday}
                </span>
                <span className="text-muted-foreground font-medium tabular-nums">
                  {dayDate}
                </span>
              </>
            )
            return (
              <div
                key={day.getTime()}
                data-slot="event-calendar-agenda-day"
                data-today={isToday(day) || undefined}
                // A named group per day so a screen reader can step day by day
                // (and hear how full one is) instead of arrowing every row.
                role="group"
                aria-label={`${weekday}, ${dayDate}, ${settings.i18n.labels.events(items.length)}`}
              >
                {/* Group header: weekday (leading) + full date (trailing) */}
                <div
                  data-slot="event-calendar-agenda-day-header"
                  // The day bar is the agenda's only structure, so give it a
                  // heading level: the H key and the rotor can jump between
                  // days, which is the whole point of a long agenda.
                  role="heading"
                  aria-level={3}
                  className={cn(
                    "bg-muted sticky top-0 z-10 flex items-baseline justify-between gap-4 border-b px-4 py-2",
                    viewConfig.classNames?.agendaDayHeader
                  )}
                >
                  {viewConfig.renderAgendaDayHeader?.({
                    day,
                    isToday: isToday(day),
                    segments: items,
                    defaultContent,
                  }) ?? defaultContent}
                </div>
                {items.map((segment) => (
                  <EventCalendarAgendaItem
                    key={segment.occurrence.key}
                    segment={segment}
                  />
                ))}
              </div>
            )
          })}
        </div>
      )}
    </>
  )

  const defaultProps = {
    "data-slot": "event-calendar-agenda-view",
    "data-view": "agenda",
    // Unlike the grid views the agenda has no row/column semantics to carry a
    // name, so label the region with the day range it covers - through
    // formatDayRange, so a consumer override reaches it.
    role: "group",
    "aria-label": settings.i18n.functions.formatDayRange(visibleRange, {
      locale: settings.locale,
    }),
    className: cn(
      "flex min-h-0 flex-1 flex-col overflow-hidden border-t",
      viewConfig.classNames?.agendaView,
      className
    ),
    children: native ? (
      <div
        data-slot="scroll-area-viewport"
        data-ec-native-scroll=""
        className="h-full overflow-y-auto"
      >
        {body}
      </div>
    ) : (
      // the scrollbar lies over the sticky day bars, which are z-10
      <ScrollArea className="h-full [&>[data-slot=scroll-area-scrollbar]]:z-20">
        {body}
      </ScrollArea>
    ),
  }

  return (
    <EventCalendarViewContext.Provider value={{ view: "agenda" }}>
      {useRender({
        defaultTagName: "div",
        render,
        props: mergeProps<"div">(defaultProps, props),
      })}
    </EventCalendarViewContext.Provider>
  )
}

/**
 * One agenda row: a full-width, selectable table row - time column, color dot,
 * and title (all replaceable via renderAgendaEvent). Clicking selects the
 * event (drag/resize stay off in the agenda).
 */
function EventCalendarAgendaItem({
  segment,
}: {
  segment: EventCalendarSegment
}) {
  const viewConfig = useEventCalendarViewConfig()
  return (
    <EventCalendarEvent
      segment={segment}
      className={cn(
        // read-only list: hover only, no selected/focused styling on click
        "hover:bg-accent/40 gap-3 rounded-none border-b px-4 py-2.5 transition-colors",
        viewConfig.classNames?.agendaItem
      )}
    />
  )
}

export { EventCalendarAgendaView }
export type { EventCalendarAgendaViewProps }