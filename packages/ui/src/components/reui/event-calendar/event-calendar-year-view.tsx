"use client"

import { useMemo, useRef, useState, type KeyboardEvent } from "react"
import {
  EventCalendarViewContext,
  useEventCalendar,
  useEventCalendarSelector,
  useEventCalendarSettings,
  useEventCalendarViewConfig,
} from "#components/reui/event-calendar/event-calendar"
import {
  getDayKey,
  toZoned,
} from "#components/reui/event-calendar/event-calendar-lib"
import type { CalendarView } from "#components/reui/event-calendar/event-calendar-types"
import { mergeProps } from "@base-ui/react/merge-props"
import { useRender } from "@base-ui/react/use-render"
import {
  addDays,
  addMonths,
  format,
  getDaysInMonth,
  startOfWeek,
  startOfYear,
} from "date-fns"

import { cn } from "#lib/cn"
import { ScrollArea } from "#components/ui/scroll-area"

// A click on a day opens the first of these the calendar's `views` holds.
const DAY_VIEWS: CalendarView[] = ["day", "week", "month"]

// Arrow keys move one day sideways and one week up or down.
const KEY_STEPS: Record<string, number> = {
  ArrowLeft: -1,
  ArrowRight: 1,
  ArrowUp: -7,
  ArrowDown: 7,
}

interface EventCalendarYearViewProps extends useRender.ComponentProps<"div"> {}

/**
 * The twelve months of the anchor date's year. A dot marks each day with
 * events; a click opens that day in the day view, or the week or month view
 * when `views` has no day view. The days form one roving
 * tab stop, so Tab leaves the year in one press and the arrow keys walk it.
 */
function EventCalendarYearView({
  className,
  render,
  ...props
}: EventCalendarYearViewProps) {
  const instance = useEventCalendar()
  const settings = useEventCalendarSettings()
  const viewConfig = useEventCalendarViewConfig()
  const { timeZone, locale, weekStartsOn } = settings
  const anchorDate = useEventCalendarSelector((state) => state.date, {
    isEqual: (a, b) => a.getTime() === b.getTime(),
  })
  // The index rebuilds whenever the events change, so its identity is the
  // subscription (see the agenda view). The store sets the visible range to
  // the whole year, so byDay holds every day of it.
  const index = useEventCalendarSelector(() => instance.internals.getIndex())
  const bodyRef = useRef<HTMLDivElement>(null)
  const [focusKey, setFocusKey] = useState<string | null>(null)

  const yearStart = startOfYear(toZoned(anchorDate, timeZone))
  const yearStartMs = yearStart.getTime()
  const months = useMemo(
    () =>
      Array.from({ length: 12 }, (_, m) => {
        const monthStart = addMonths(toZoned(new Date(yearStartMs), timeZone), m)
        return {
          start: monthStart,
          days: Array.from({ length: getDaysInMonth(monthStart) }, (_, d) =>
            addDays(monthStart, d)
          ),
        }
      }),
    [yearStartMs, timeZone]
  )
  const dayKeys = months.flatMap(({ days }) =>
    days.map((day) => getDayKey(day, timeZone))
  )

  const yearPrefix = format(yearStart, "yyyy-")
  const tabKey =
    focusKey?.startsWith(yearPrefix) === true
      ? focusKey
      : getDayKey(anchorDate, timeZone)
  const todayKey = getDayKey(new Date(), timeZone)

  const weekdays = Array.from({ length: 7 }, (_, i) =>
    format(
      addDays(startOfWeek(yearStart, { weekStartsOn }), i),
      settings.i18n.formats.monthDayHeaderNarrow,
      { locale }
    )
  )

  const dayView = DAY_VIEWS.find((v) => settings.views.includes(v))
  const openDay = (day: Date) => {
    if (settings.onDayClick) {
      settings.onDayClick(day)
      return
    }
    instance.api.goTo(day)
    if (dayView) instance.api.setView(dayView)
  }

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    const step = KEY_STEPS[e.key]
    const key = (e.target as HTMLElement).dataset.day
    if (step === undefined || key === undefined) return
    const target = dayKeys[dayKeys.indexOf(key) + step]
    if (target === undefined) return
    const button = bodyRef.current?.querySelector<HTMLButtonElement>(
      `[data-day="${target}"]`
    )
    if (!button) return
    e.preventDefault()
    button.focus()
  }

  const native = viewConfig.scrollbars === "native"

  const body = (
    <div
      ref={bodyRef}
      onKeyDown={onKeyDown}
      className="grid grid-cols-[repeat(auto-fill,minmax(15rem,1fr))] gap-x-6 gap-y-8 p-4"
    >
      {months.map(({ start, days }) => {
        const lead = (start.getDay() - weekStartsOn + 7) % 7
        return (
          <section
            key={start.getTime()}
            data-slot="event-calendar-year-month"
            aria-label={format(start, settings.i18n.formats.monthTitle, {
              locale,
            })}
          >
            <div
              role="heading"
              aria-level={3}
              className="text-foreground mb-2 px-1 text-sm font-semibold"
            >
              {format(start, settings.i18n.formats.yearMonthTitle, { locale })}
            </div>
            <div className="grid grid-cols-7 text-center">
              {weekdays.map((weekday, i) => (
                <span
                  key={i}
                  aria-hidden="true"
                  className="text-muted-foreground py-1 text-xs font-medium"
                >
                  {weekday}
                </span>
              ))}
              {lead > 0 && <span style={{ gridColumn: `span ${lead}` }} />}
              {days.map((day) => {
                const key = getDayKey(day, timeZone)
                const bucket = index.byDay.get(key)
                const count =
                  (bucket?.allDay.length ?? 0) + (bucket?.timed.length ?? 0)
                const isToday = key === todayKey
                const label = format(day, settings.i18n.formats.dayAria, {
                  locale,
                })
                return (
                  <button
                    key={key}
                    type="button"
                    data-day={key}
                    data-today={isToday || undefined}
                    data-has-events={count > 0 || undefined}
                    aria-current={isToday ? "date" : undefined}
                    aria-label={
                      count > 0
                        ? `${label}, ${settings.i18n.labels.events(count)}`
                        : label
                    }
                    tabIndex={key === tabKey ? 0 : -1}
                    onFocus={() => setFocusKey(key)}
                    onClick={() => openDay(day)}
                    className={cn(
                      "relative flex aspect-square items-center justify-center rounded-md text-sm tabular-nums",
                      "hover:bg-accent focus-visible:ring-ring/50 outline-none focus-visible:ring-3",
                      isToday && "bg-primary text-primary-foreground hover:bg-primary/90"
                    )}
                  >
                    {format(day, "d", { locale })}
                    {count > 0 && (
                      <span
                        aria-hidden="true"
                        className={cn(
                          "absolute bottom-1 size-1 rounded-full",
                          isToday ? "bg-primary-foreground" : "bg-primary"
                        )}
                      />
                    )}
                  </button>
                )
              })}
            </div>
          </section>
        )
      })}
    </div>
  )

  const defaultProps = {
    "data-slot": "event-calendar-year-view",
    "data-view": "year",
    role: "group",
    "aria-label": format(yearStart, settings.i18n.formats.yearTitle, {
      locale,
    }),
    className: cn(
      "flex min-h-0 flex-1 flex-col overflow-hidden border-t",
      viewConfig.classNames?.yearView,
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
      <ScrollArea className="h-full">{body}</ScrollArea>
    ),
  }

  return (
    <EventCalendarViewContext.Provider value={{ view: "year" }}>
      {useRender({
        defaultTagName: "div",
        render,
        props: mergeProps<"div">(defaultProps, props),
      })}
    </EventCalendarViewContext.Provider>
  )
}

export { EventCalendarYearView }
export type { EventCalendarYearViewProps }
