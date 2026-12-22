"use client"

import { useRef, type HTMLAttributes, type KeyboardEvent } from "react"
import {
  useEventCalendar,
  useEventCalendarSelector,
} from "#components/reui/event-calendar/event-calendar"
import {
  toZoned,
  zonedStartOfDay,
} from "#components/reui/event-calendar/event-calendar-lib"
import {
  add,
  addDays,
  addMinutes,
  format,
  isSameDay,
  setHours,
  subMilliseconds,
} from "date-fns"
import { flushSync } from "react-dom"

interface Slot {
  start: Date
  end: Date
}

const KEY_STEPS: Record<string, { snaps?: number; days?: number }> = {
  ArrowUp: { snaps: -1 },
  ArrowDown: { snaps: 1 },
  ArrowLeft: { days: -1 },
  ArrowRight: { days: 1 },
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

  const gridStart = zonedStartOfDay(days[0], timeZone)
  const gridEnd = addDays(
    zonedStartOfDay(days[days.length - 1], timeZone),
    1
  )
  const slotAt = (start: Date): Slot => ({
    start,
    end: addMinutes(start, settings.slotDuration),
  })
  // where the last pick was, else this hour today, else this hour on the first day
  const firstSlot = (): Slot => {
    const last = lastStart.current
    if (last && last >= gridStart && last < gridEnd) return slotAt(last)
    const now = toZoned(new Date(), timeZone)
    const isTodayShown = days.some((day) =>
      isSameDay(toZoned(day, timeZone), now)
    )
    const lastHour = endHour - Math.ceil(settings.slotDuration / 60)
    const hour = Math.max(startHour, Math.min(now.getHours(), lastHour))
    const day = isTodayShown ? zonedStartOfDay(now, timeZone) : gridStart
    return slotAt(setHours(day, hour))
  }
  // both ends on a day the grid shows, within the hours it shows
  const isDrawn = ({ start, end }: Slot): boolean =>
    start >= gridStart &&
    end <= gridEnd &&
    start >= addMinutes(zonedStartOfDay(start, timeZone), startHour * 60) &&
    end <=
      addMinutes(
        zonedStartOfDay(subMilliseconds(end, 1), timeZone),
        endHour * 60
      )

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
    const move = (at: Date) =>
      add(toZoned(at, timeZone), {
        days: step.days ?? 0,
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
