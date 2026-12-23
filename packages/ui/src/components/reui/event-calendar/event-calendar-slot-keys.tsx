"use client"

import { useRef, type HTMLAttributes, type KeyboardEvent } from "react"
import {
  useEventCalendar,
  useEventCalendarSelector,
} from "#components/reui/event-calendar/event-calendar"
import {
  fromDayMinutes,
  rangeFromDayMinutes,
  toDayMinutes,
  toZoned,
  zonedStartOfDay,
} from "#components/reui/event-calendar/event-calendar-lib"
import { addMinutes, format, isSameDay } from "date-fns"
import { flushSync } from "react-dom"

interface Slot {
  start: Date
  end: Date
}

const KEY_STEPS: Record<string, { snaps?: number; columns?: number }> = {
  ArrowUp: { snaps: -1 },
  ArrowDown: { snaps: 1 },
  ArrowLeft: { columns: -1 },
  ArrowRight: { columns: 1 },
}

/**
 * Picks a slot in the time grid from the keyboard. The first arrow shows the
 * slot, the arrows then move it, Shift and an arrow move its end, Enter picks it
 * and Escape lets it go. It is the slot draft a drag draws and reports, so both
 * look the same and reach the same callback.
 */
function useEventCalendarSlotKeys({
  days,
  startHour,
  endHour,
}: {
  days: Date[]
  startHour: number
  endHour: number
}): HTMLAttributes<HTMLElement> {
  const { api, getState, internals, settings } = useEventCalendar()
  const { timeZone, i18n, locale } = settings
  const lastStart = useRef<Date | null>(null)
  const enabled = useEventCalendarSelector(
    (state) => state.interactions.selectSlot
  )
  if (!enabled) return {}

  // what each day's column draws, so a slot is never picked out of sight
  const columns = days.map((day) => {
    const dayStart = zonedStartOfDay(day, timeZone)
    return {
      dayStart,
      from: fromDayMinutes(startHour * 60, dayStart, timeZone),
      to: fromDayMinutes(endHour * 60, dayStart, timeZone),
    }
  })
  const columnOfStart = (at: Date) =>
    columns.findIndex(({ from, to }) => at >= from && at < to)
  const columnOfEnd = (at: Date) =>
    columns.findIndex(({ from, to }) => at > from && at <= to)
  const isDrawn = ({ start, end }: Slot) =>
    columnOfStart(start) !== -1 && columnOfEnd(end) !== -1

  // the last slot of the day is cut short, as it is for a click
  const slotAt = (minutes: number, dayStart: Date): Slot =>
    rangeFromDayMinutes(
      minutes,
      Math.min(minutes + settings.slotDuration, endHour * 60),
      dayStart,
      timeZone
    )

  // where the last pick was, else this hour today, else this hour on the first day
  const firstSlot = (): Slot => {
    const last = lastStart.current
    const lastColumn = last && columns[columnOfStart(last)]
    if (lastColumn) {
      const { dayStart } = lastColumn
      const again = slotAt(toDayMinutes(last, dayStart, timeZone), dayStart)
      if (isDrawn(again)) return again
    }
    const now = toZoned(new Date(), timeZone)
    const { dayStart } =
      columns.find((column) => isSameDay(column.dayStart, now)) ?? columns[0]
    const latest = endHour * 60 - settings.slotDuration
    const hour = Math.min(now.getHours() * 60, latest)
    return slotAt(Math.max(startHour * 60, hour), dayStart)
  }

  const show = (slot: Slot, grid: HTMLElement) => {
    const draft = { ...slot, allDay: false, view: getState().view }
    if (settings.canSelectSlot && !settings.canSelectSlot(draft)) return
    flushSync(() => internals.setSlotDraft(draft))
    grid
      .querySelector("[data-slot=event-calendar-slot-draft]")
      ?.scrollIntoView({ block: "nearest" })
    const announcer = internals
      .getRootEl()
      ?.querySelector("[data-slot=event-calendar-announcer]")
    if (!announcer) return
    const start = toZoned(slot.start, timeZone)
    const time = i18n.functions.formatEventTime(
      start,
      toZoned(slot.end, timeZone),
      false,
      { locale }
    )
    announcer.textContent = `${format(start, i18n.formats.dayAria, { locale })}, ${time}`
  }

  const onKeyDown = (e: KeyboardEvent<HTMLElement>) => {
    if (e.target !== e.currentTarget) return
    if (e.ctrlKey || e.metaKey || e.altKey) return
    const shown = getState().slotDraft

    if (e.key === "Escape" && shown) {
      e.preventDefault()
      e.stopPropagation()
      internals.setSlotDraft(null)
      return
    }
    if (e.key === "Enter") {
      e.preventDefault()
      const { start, end } = shown ?? firstSlot()
      const draft = { start, end, allDay: false, view: getState().view }
      if (settings.canSelectSlot && !settings.canSelectSlot(draft)) return
      lastStart.current = start
      internals.setSlotDraft(null)
      api.select({ slot: { start, end, allDay: false } })
      settings.onSelectSlot?.(draft)
      return
    }

    const step = KEY_STEPS[e.key]
    if (!step) return
    e.preventDefault()
    if (!shown) {
      show(firstSlot(), e.currentTarget)
      return
    }
    const column = e.shiftKey ? columnOfEnd(shown.end) : columnOfStart(shown.start)
    const nextColumn = columns[column + (step.columns ?? 0)]
    if (!nextColumn) return
    const { dayStart } = columns[column]
    const minutesOf = (at: Date) => toDayMinutes(at, dayStart, timeZone)
    // The next line of the grid. Lines the clock skips are passed over, and the
    // hour it repeats is one hour of lines, as it is for a drag.
    const nextLine = (at: Date) => {
      const by = (step.snaps ?? 0) * settings.snapDuration
      let minutes = minutesOf(at)
      let next: Date
      do {
        minutes += by
        next = fromDayMinutes(minutes, dayStart, timeZone)
      } while (by < 0 ? next >= at : next <= at)
      return next
    }
    const move = (at: Date) =>
      step.snaps
        ? nextLine(at)
        : fromDayMinutes(minutesOf(at), nextColumn.dayStart, timeZone)
    const start = e.shiftKey ? shown.start : move(shown.start)
    const startColumn = columns[columnOfStart(start)]
    if (!startColumn) return
    // A slot the day's end cut short gets its length back as it moves away, and
    // one that reaches the end is cut there. A stretch past the day is kept.
    const whole = fromDayMinutes(
      minutesOf(shown.start) + settings.slotDuration,
      dayStart,
      timeZone
    )
    const dayEnd = columns[column].to
    const isCut = !e.shiftKey && +shown.end === +dayEnd && shown.end < whole
    let end = move(isCut ? whole : shown.end)
    if (!e.shiftKey && shown.end <= dayEnd && end > startColumn.to)
      end = startColumn.to
    // moved onto the hour a spring day skips, the slot keeps its length
    if (!e.shiftKey && end <= start)
      end = addMinutes(start, minutesOf(shown.end) - minutesOf(shown.start))
    if (!isDrawn({ start, end })) return
    if (end < addMinutes(start, settings.snapDuration)) return
    show({ start, end }, e.currentTarget)
  }

  const letGo = () => {
    if (getState().slotDraft) internals.setSlotDraft(null)
  }

  return {
    // arrows would otherwise go to a screen reader's own cursor
    role: "application",
    "aria-label": i18n.labels.timeGrid,
    tabIndex: 0,
    onKeyDown,
    onBlur: letGo,
    onPointerDown: letGo,
  }
}

export { useEventCalendarSlotKeys }
