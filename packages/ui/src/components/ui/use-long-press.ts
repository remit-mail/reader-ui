"use client"

import { type HTMLAttributes, type PointerEvent, useEffect, useRef } from "react"

// How long a press lasts before it counts as a long press, and how far the finger may
// drift meanwhile, so a swipe never starts one. A finger that holds still still drifts
// more than 10px. A scroll needs no limit: the browser takes the pointer.
const PRESS_MS = 500
const SLOP_PX = 36

// A swipe can start slower than that. So the press starts over each time the finger gets
// this much further from where it began. A hand that shakes doesn't get further.
const REST_PX = 10

// Selection mode moves the rows, so the click that ends the press can land on whatever
// is under the finger by then. It is swallowed wherever it lands, up to the next press.
// Another finger or the mouse may go down before this pointer lifts. That is no next press.
const swallowReleaseClick = (pointerId: number) => {
  const done = new AbortController()
  let lifted = false
  const once = { capture: true, signal: done.signal }
  document.addEventListener(
    "click",
    (event) => {
      event.preventDefault()
      event.stopPropagation()
      done.abort()
    },
    once
  )
  document.addEventListener("pointerup", (event) => (lifted ||= event.pointerId === pointerId), once)
  document.addEventListener("pointerdown", () => lifted && done.abort(), once)
  // No click follows.
  document.addEventListener("pointercancel", (event) => event.pointerId === pointerId && done.abort(), once)
}

// A long press on an element, such as a list row, to start selection mode. The click
// that ends a long press is swallowed, so the row does not also open.
export function useLongPress({ onLongPress, disabled = false }: { onLongPress: () => void; disabled?: boolean }): {
  longPressProps: HTMLAttributes<HTMLElement>
} {
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  const start = useRef({ pointerId: -1, x: 0, y: 0 })
  const reached = useRef(0)
  const touch = useRef(false)

  useEffect(() => () => clearTimeout(timer.current), [])

  const cancel = () => {
    clearTimeout(timer.current)
    timer.current = undefined
  }
  const wait = ({ pointerId }: PointerEvent, distance: number) => {
    cancel()
    reached.current = distance
    timer.current = setTimeout(() => {
      timer.current = undefined
      swallowReleaseClick(pointerId)
      onLongPress()
    }, PRESS_MS)
  }

  return {
    longPressProps: {
      onPointerDown: (event) => {
        touch.current = event.pointerType === "touch"
        if (disabled || event.button !== 0) return
        start.current = { pointerId: event.pointerId, x: event.clientX, y: event.clientY }
        wait(event, 0)
      },
      onPointerMove: (event) => {
        if (timer.current === undefined || event.pointerId !== start.current.pointerId) return
        const distance = Math.hypot(event.clientX - start.current.x, event.clientY - start.current.y)
        if (distance > SLOP_PX) cancel()
        else if (distance > reached.current + REST_PX) wait(event, distance)
      },
      onPointerUp: cancel,
      onPointerLeave: cancel,
      onPointerCancel: cancel,
      // A touch screen opens its own menu on a long press; the press is ours.
      onContextMenu: (event) => {
        if (!disabled && touch.current) event.preventDefault()
      },
    },
  }
}
