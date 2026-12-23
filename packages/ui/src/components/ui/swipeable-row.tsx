"use client"

import { useDrag } from "@use-gesture/react"
import { type ComponentType, type ReactNode, useEffect, useRef, useState } from "react"

import { cn } from "#lib/cn"

// How wide a revealed action is.
const ACTION_PX = 88

// With `actOnRelease`, how far the row travels before letting go acts.
const RELEASE_PX = 96

export type SwipeAction = {
  label: string
  icon: ComponentType
  /** Red. Only for one-way actions. */
  destructive?: boolean
  onAct: () => void
}

// A list row that reveals one action on each side: swipe right for `leading`, left for
// `trailing`. A swipe past half the action's width leaves it open; a tap on the row
// closes it. With `actOnRelease` the row follows the finger all the way instead: letting
// go past RELEASE_PX acts, and letting go sooner slides it back. The same actions stay
// reachable without a swipe, such as on the open item.
export function SwipeableRow({
  leading,
  trailing,
  actOnRelease = false,
  children,
}: {
  leading?: SwipeAction
  trailing?: SwipeAction
  /** One movement, no second tap. Only for actions the user can undo. */
  actOnRelease?: boolean
  children: ReactNode
}) {
  const [swiped, setSwiped] = useState(0)
  // An action that goes away, such as in selection mode, closes the row over it.
  const reach = actOnRelease ? Infinity : ACTION_PX
  const within = (x: number) => Math.min(leading ? reach : 0, Math.max(trailing ? -reach : 0, x))
  const offset = within(swiped)
  const [dragging, setDragging] = useState(false)
  // A drag ends in a click on the row; that click must not open it.
  const dragged = useRef(false)

  // A row let go at speed counts as a fling to Chromium, even though the row takes no scroll,
  // and the next tap within a second then only stops that fling. So a sideways drag cancels
  // the browser's own handling. React's touch listeners are passive and can't.
  const row = useRef<HTMLDivElement>(null)
  const sideways = useRef(false)
  useEffect(() => {
    const element = row.current
    const cancel = (event: TouchEvent) => {
      if (sideways.current && event.cancelable) event.preventDefault()
    }
    element?.addEventListener("touchmove", cancel, { passive: false })
    return () => element?.removeEventListener("touchmove", cancel)
  }, [])

  const bind = useDrag(
    ({ active, tap, event, movement: [mx], memo = offset }) => {
      sideways.current = active
      if (tap) {
        dragged.current = false
        return memo
      }
      dragged.current = true
      const x = within(memo + mx)
      setDragging(active)
      if (actOnRelease) {
        setSwiped(active ? x : 0)
        // The system takes some touches over halfway, such as for Android's Back. Nobody let go then.
        if (!active && event.type !== "pointercancel" && Math.abs(x) >= RELEASE_PX) (x > 0 ? leading : trailing)?.onAct()
        return memo
      }
      setSwiped(active ? x : Math.abs(x) > ACTION_PX / 2 ? Math.sign(x) * ACTION_PX : 0)
      return memo
    },
    // Without pointer capture, a tap still clicks the button under the finger. The arrow
    // keys belong to the list.
    { axis: "x", filterTaps: true, pointer: { capture: false, keys: false } }
  )

  const action = offset > 0 ? leading : offset < 0 ? trailing : undefined
  // The full colour says that letting go now acts.
  const armed = actOnRelease && Math.abs(offset) >= RELEASE_PX

  return (
    <div className="relative overflow-hidden rounded-md">
      {action && (
        <button
          type="button"
          style={{ width: Math.abs(offset) }}
          className={cn(
            "absolute inset-y-0 flex flex-col items-center justify-center gap-1 overflow-hidden text-xs font-medium [&_svg]:size-5",
            offset > 0 ? "left-0" : "right-0",
            action.destructive ? "[--c:var(--fabric-bad)]" : "[--c:var(--fabric-accent)]",
            armed ? "bg-(--c) text-(--fabric-on-accent)" : "tint"
          )}
          onClick={() => {
            setSwiped(0)
            action.onAct()
          }}
        >
          <action.icon />
          {action.label}
        </button>
      )}
      <div
        {...bind()}
        ref={row}
        style={{ transform: `translateX(${offset}px)`, touchAction: "pan-y" }}
        className={cn(!dragging && "transition-transform duration-200 motion-reduce:transition-none")}
        onClickCapture={(event) => {
          if (!dragged.current && offset === 0) return
          dragged.current = false
          event.preventDefault()
          event.stopPropagation()
          setSwiped(0)
        }}
      >
        {children}
      </div>
    </div>
  )
}
