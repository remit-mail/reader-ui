"use client"

import { useDrag } from "@use-gesture/react"
import { type ComponentType, type ReactNode, useEffect, useRef, useState, useSyncExternalStore } from "react"

import { isZoomed, subscribeToZoom } from "./use-swipe-navigation.js"
import { cn } from "#lib/cn"

// How wide a revealed action is.
const ACTION_PX = 88

// With `actOnRelease`, how far the row travels before letting go acts.
const RELEASE_PX = 96

// The list the row is in, or else the page.
const scrollerOf = (element: Element): Element | null => {
  for (let at = element.parentElement; at; at = at.parentElement)
    if (at.scrollHeight > at.clientHeight && /auto|scroll/.test(getComputedStyle(at).overflowY)) return at
  return document.scrollingElement
}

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
  // Where the row rests, and where a finger has it now. A drag that ends early leaves only
  // the first, so the row goes back.
  const [rest, setRest] = useState(0)
  const [drag, setDrag] = useState<number | null>(null)
  const reach = actOnRelease ? Infinity : ACTION_PX
  const within = (x: number) => Math.min(leading ? reach : 0, Math.max(trailing ? -reach : 0, x))
  const offset = within(drag ?? rest)
  // An action that goes away, such as in selection mode, closes the row over it for good.
  if (rest !== within(rest)) setRest(within(rest))
  // The finger that can still move the row, and whether it did. A drag ends in a click on
  // the row; that click must not open it.
  const mover = useRef<number | null>(null)
  const dragged = useRef(false)
  // How high the finger last was, once its drag turned into a scroll.
  const scrolledTo = useRef<number | null>(null)
  const zoomed = useSyncExternalStore(subscribeToZoom, isZoomed, () => false)

  const row = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const element = row.current!
    // Any other pointer, wherever it lands, ends the drag. A new touch has a new id, so the
    // finger of an ended drag can't move the row again. A mouse never moves it.
    const down = (event: PointerEvent) => {
      mover.current = event.isPrimary && event.pointerType === "touch" ? event.pointerId : null
      dragged.current = false
      scrolledTo.current = null
      setDrag(null)
    }
    // Chromium takes a row let go at speed for a fling, and the next tap within a second then
    // only stops that fling. So a drag cancels the browser's own handling of the touch.
    // React's touch listeners are passive and can't. The browser never scrolls in a touch that
    // started sideways either, so the row scrolls the list itself.
    const move = (event: TouchEvent) => {
      if (!dragged.current || !event.cancelable) return
      event.preventDefault()
      if (scrolledTo.current === null) return
      const { clientY } = event.touches[0]!
      scrollerOf(element)?.scrollBy({ top: scrolledTo.current - clientY, behavior: "instant" })
      scrolledTo.current = clientY
    }
    window.addEventListener("pointerdown", down, true)
    element.addEventListener("touchmove", move, { passive: false })
    return () => {
      window.removeEventListener("pointerdown", down, true)
      element.removeEventListener("touchmove", move)
    }
  }, [])

  // So does an action that comes or goes under the finger.
  const canLead = leading !== undefined
  const canTrail = trailing !== undefined
  useEffect(() => {
    mover.current = null
    setDrag(null)
  }, [canLead, canTrail])

  const bind = useDrag(
    ({ active, tap, event, initial: [x0, y0] }) => {
      const { type, pointerId, clientX, clientY } = event as PointerEvent
      if (tap || pointerId !== mover.current) return
      // From the event itself: useDrag's own values stay at the last move on release.
      const dx = clientX - x0
      dragged.current = true
      // A thumb that scrolls draws an arc, which can start sideways. Once it went further up
      // or down than sideways it is no swipe, and this touch can't move the row again.
      if (Math.abs(clientY - y0) > Math.abs(dx)) {
        mover.current = null
        scrolledTo.current = clientY
        setDrag(null)
        return
      }
      const x = within(rest + dx)
      setDrag(active ? x : null)
      // The browser or the phone takes some touches over, such as for a pinch or Android's
      // Back. They end in pointercancel: nobody let go.
      if (type !== "pointerup") return
      if (!actOnRelease) setRest(Math.abs(x) > ACTION_PX / 2 ? Math.sign(x) * ACTION_PX : 0)
      else if (Math.abs(x) >= RELEASE_PX) (x > 0 ? leading : trailing)?.onAct()
    },
    // Without pointer capture, a tap still clicks the button under the finger. The arrow
    // keys belong to the list.
    { axis: "x", filterTaps: true, enabled: !zoomed && (canLead || canTrail), pointer: { capture: false, keys: false } }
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
            setRest(0)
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
        style={{ transform: `translateX(${offset}px)`, touchAction: zoomed ? "auto" : "pan-y pinch-zoom" }}
        className={cn(drag === null && "transition-transform duration-200 motion-reduce:transition-none")}
        onClickCapture={(event) => {
          if (!dragged.current && offset === 0) return
          dragged.current = false
          event.preventDefault()
          event.stopPropagation()
          setRest(0)
        }}
      >
        {children}
      </div>
    </div>
  )
}
