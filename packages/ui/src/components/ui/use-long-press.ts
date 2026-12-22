"use client"

import { type HTMLAttributes, useEffect, useRef } from "react"

// How long a press lasts before it counts as a long press, and how far the finger may
// drift meanwhile, so a swipe never starts one. A finger that holds still still drifts
// more than 10px. A scroll needs no limit: the browser takes the pointer.
const PRESS_MS = 500
const SLOP_PX = 36

// A long press on an element, such as a list row, to start selection mode. The click
// that ends a long press is swallowed, so the row does not also open.
export function useLongPress({ onLongPress, disabled = false }: { onLongPress: () => void; disabled?: boolean }): {
  longPressProps: HTMLAttributes<HTMLElement>
} {
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  const start = useRef({ x: 0, y: 0 })
  const fired = useRef(false)
  const touch = useRef(false)

  useEffect(() => () => clearTimeout(timer.current), [])

  const cancel = () => clearTimeout(timer.current)

  return {
    longPressProps: {
      onPointerDown: (event) => {
        fired.current = false
        touch.current = event.pointerType === "touch"
        if (disabled || event.button !== 0) return
        start.current = { x: event.clientX, y: event.clientY }
        timer.current = setTimeout(() => {
          fired.current = true
          onLongPress()
        }, PRESS_MS)
      },
      onPointerMove: (event) => {
        if (Math.hypot(event.clientX - start.current.x, event.clientY - start.current.y) > SLOP_PX) cancel()
      },
      onPointerUp: cancel,
      onPointerLeave: cancel,
      onPointerCancel: cancel,
      onClickCapture: (event) => {
        if (!fired.current) return
        fired.current = false
        event.preventDefault()
        event.stopPropagation()
      },
      // A touch screen opens its own menu on a long press; the press is ours.
      onContextMenu: (event) => {
        if (!disabled && touch.current) event.preventDefault()
      },
    },
  }
}
