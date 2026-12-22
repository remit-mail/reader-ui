"use client"

import { useRef, type HTMLAttributes, type KeyboardEvent } from "react"
import {
  useEventCalendar,
  useEventCalendarSelector,
} from "#components/reui/event-calendar/event-calendar"
import {
  getDayColumnBounds,
  toZoned,
  zonedStartOfDay,
} from "#components/reui/event-calendar/event-calendar-lib"
import {
  add,
  addMinutes,
  differenceInCalendarDays,
  format,
  isSameDay,
  max,
  min,
  setHours,
} from "date-fns"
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
    const bounds = getDayColumnBounds(dayStart, timeZone, startHour, endHour)
    return {
      dayStart,
      from: addMinutes(dayStart, bounds.startMin),
      to: addMinutes(dayStart, bounds.endMin),
    }
  })
  const columnOfStart = (at: Date) =>
    columns.findIndex(({ from, to }) => at >= from && at < to)
  const columnOfEnd = (at: Date) =>
    columns.findIndex(({ from, to }) => at > from && at <= to)
  const isDrawn = ({ start, end }: Slot) =>
    columnOfStart(start) !== -1 && columnOfEnd(end) !== -1

  // where the last pick was, else this hour today, else this hour on the first day
  const firstSlot = (): Slot => {
    const last = lastStart.current
    if (last) {
      const again = { start: last, end: addMinutes(last, settings.slotDuration) }
      if (isDrawn(again)) return again
    }
    const now = toZoned(new Date(), timeZone)
    const { dayStart, from, to } =
      columns.find((column) => isSameDay(column.dayStart, now)) ?? columns[0]
    const hour = setHours(dayStart, now.getHours())
    const latest = addMinutes(to, -settings.slotDuration)
    const start = max([from, min([hour, latest])])
    return { start, end: addMinutes(start, settings.slotDuration) }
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
    const move = (at: Date) =>
      add(toZoned(at, timeZone), {
        days: differenceInCalendarDays(
          nextColumn.dayStart,
          columns[column].dayStart
        ),
        minutes: (step.snaps ?? 0) * settings.snapDuration,
      })
    const start = e.shiftKey ? shown.start : move(shown.start)
    const end = move(shown.end)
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
