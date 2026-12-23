"use client"

import { useDrag } from "@use-gesture/react"
import { type ComponentType, type ReactNode, useRef, useState } from "react"

import { cn } from "#lib/cn"

// How wide a revealed action is.
const ACTION_PX = 88

export type SwipeAction = {
  label: string
  icon: ComponentType
  /** Red. Only for one-way actions. */
  destructive?: boolean
  onAct: () => void
}

// A list row that reveals one action on each side: swipe right for `leading`, left for
// `trailing`. A swipe past half the action's width leaves it open; a tap on the row
// closes it. The same actions stay reachable without a swipe, such as on the open item.
export function SwipeableRow({
  leading,
  trailing,
  children,
}: {
  leading?: SwipeAction
  trailing?: SwipeAction
  children: ReactNode
}) {
  const [swiped, setSwiped] = useState(0)
  const within = (x: number) => Math.min(leading ? ACTION_PX : 0, Math.max(trailing ? -ACTION_PX : 0, x))
  const offset = within(swiped)
  // An action that goes away, such as in selection mode, closes the row over it for good.
  if (swiped !== offset) setSwiped(offset)
  const [dragging, setDragging] = useState(false)
  // A drag ends in a click on the row; that click must not open it.
  const dragged = useRef(false)

  const bind = useDrag(
    ({ active, tap, movement: [mx], memo = offset }) => {
      if (tap) {
        dragged.current = false
        return memo
      }
      dragged.current = true
      const x = within(memo + mx)
      setDragging(active)
      setSwiped(active ? x : Math.abs(x) > ACTION_PX / 2 ? Math.sign(x) * ACTION_PX : 0)
      return memo
    },
    // Without pointer capture, a tap still clicks the button under the finger. The arrow
    // keys belong to the list.
    { axis: "x", filterTaps: true, pointer: { capture: false, keys: false } }
  )

  const action = offset > 0 ? leading : offset < 0 ? trailing : undefined

  return (
    <div className="relative overflow-hidden rounded-md">
      {action && (
        <button
          type="button"
          style={{ width: Math.abs(offset) }}
          className={cn(
            "absolute inset-y-0 flex flex-col items-center justify-center gap-1 overflow-hidden text-xs font-medium [&_svg]:size-5",
            offset > 0 ? "left-0" : "right-0",
            action.destructive ? "tint [--c:var(--fabric-bad)]" : "tint [--c:var(--fabric-accent)]"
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
