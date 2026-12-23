"use client"

import { useDrag } from "@use-gesture/react"
import {
  type HTMLAttributes,
  type RefObject,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from "react"

// How a swipe between items feels. What moves under the finger is the element that
// carries `moves`.
export const SWIPE = {
  // The way the finger goes to open the next item.
  next: "left" as "left" | "right",
  // Letting go opens the item past this share of its width, or sooner at this speed
  // (pixels per millisecond). Anything less puts the item back.
  distance: 0.4,
  speed: 0.4,
  // How far the item follows the finger, and how far with nothing on that side.
  follow: 1,
  followAtEnd: 0.4,
  // The space between the item and the one that comes in.
  gap: 16,
}

const SETTLE_MS = 200

export type SwipeSide = "next" | "previous"

// While the page is zoomed in, a finger pans it.
export const isZoomed = () => (window.visualViewport?.scale ?? 1) > 1.01
export const subscribeToZoom = (notify: () => void) => {
  window.visualViewport?.addEventListener("resize", notify)
  return () => window.visualViewport?.removeEventListener("resize", notify)
}

// Swipes on an open item, to the next one and to the previous one. Put `bind()` on the element that scrolls and `moves` on the one that follows
// the finger, inside a parent that clips it. While `side` is set, show what comes in on
// that side of it. `item` names the open item: once it changes, the new one stands in
// place. Vertical moves and pinches stay with the browser.
export function useSwipeNavigation({
  item,
  onNext,
  onPrevious,
  enabled = true,
}: {
  item: string
  onNext?: () => void
  onPrevious?: () => void
  enabled?: boolean
}): {
  moves: RefObject<HTMLDivElement | null>
  side: SwipeSide | undefined
  /** Opens an item that is still sliding in at once, before something else acts on it. */
  arrive: () => void
  /** The old item is on its way out, until `item` changes. */
  isLeaving: () => boolean
  bind: () => HTMLAttributes<HTMLElement>
} {
  const moves = useRef<HTMLDivElement>(null)
  const [side, setSide] = useState<SwipeSide>()
  const settling = useRef<{ timer: ReturnType<typeof setTimeout>; leave?: () => void }>(undefined)
  const zoomed = useSyncExternalStore(subscribeToZoom, isZoomed, () => false)

  const place = (x: number, ms = 0) => {
    const { style } = moves.current!
    style.transition = ms ? `transform ${ms}ms ease-out` : ""
    style.transform = x ? `translateX(${x}px)` : ""
  }

  const settle = (x: number, done: () => void) => {
    const ms = window.matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : SETTLE_MS
    place(x, ms)
    return setTimeout(done, ms)
  }
  const arrive = () => {
    if (!settling.current?.leave) return
    const { timer, leave } = settling.current
    clearTimeout(timer)
    settling.current = { timer, leave: () => undefined }
    leave()
  }
  const isLeaving = () => settling.current?.leave !== undefined

  // biome-ignore lint/correctness/useExhaustiveDependencies: a new item starts in place
  useLayoutEffect(() => {
    clearTimeout(settling.current?.timer)
    settling.current = undefined
    place(0)
    setSide(undefined)
  }, [item])
  useEffect(() => () => clearTimeout(settling.current?.timer), [])

  const style = {
    touchAction: zoomed ? "auto" : "pan-y pinch-zoom",
    overscrollBehaviorX: "none",
  } as const
  // A finger that lets go at speed counts as a fling to Chromium, even though nothing
  // scrolls sideways, and the next tap then only stops that fling. So a sideways drag
  // cancels the browser's own handling. React's touch listeners are passive and can't.
  const sideways = useRef(false)
  useEffect(() => {
    const element = moves.current
    const cancel = (event: TouchEvent) => {
      if (sideways.current && event.cancelable) event.preventDefault()
    }
    element?.addEventListener("touchmove", cancel, { passive: false })
    return () => element?.removeEventListener("touchmove", cancel)
  }, [])

  const drag = useDrag(
    ({ event, last, tap, touches, cancel, movement: [mx], velocity: [speed], direction: [dx] }) => {
      sideways.current = false
      // Only a finger swipes: a mouse drag on an open item selects its text.
      if (tap || (event as PointerEvent).pointerType !== "touch" || isLeaving()) return
      // Two fingers pinch, and a finger on selected text moves the selection.
      if (!last && (touches > 1 || document.getSelection()?.isCollapsed === false)) return cancel()
      // A move the browser takes over, such as a scroll or a pinch, ends in pointercancel.
      const released = last && event.type === "pointerup"

      const towards = (mx < 0 ? "left" : "right") === SWIPE.next ? "next" : "previous"
      const open = towards === "next" ? onNext : onPrevious
      if (!last) {
        sideways.current = true
        clearTimeout(settling.current?.timer)
        settling.current = undefined
        setSide(towards)
        place(mx * (open ? SWIPE.follow : SWIPE.followAtEnd))
        return
      }

      const width = moves.current!.offsetWidth
      const flicked = speed > SWIPE.speed
      const flickedBack = flicked && dx * mx < 0
      if (released && open && !flickedBack && (flicked || Math.abs(mx) > SWIPE.distance * width)) {
        settling.current = { timer: settle(Math.sign(mx) * (width + SWIPE.gap), arrive), leave: open }
        return
      }
      settling.current = { timer: settle(0, () => setSide(undefined)) }
    },
    // Without pointer capture, a tap still clicks the link under the finger. A finger
    // drifts, so its first ten pixels decide whether it swipes or scrolls.
    {
      axis: "x",
      axisThreshold: { touch: 10 },
      filterTaps: true,
      enabled: enabled && !zoomed,
      pointer: { capture: false, keys: false },
    }
  )
  return { moves, side, arrive, isLeaving, bind: () => ({ ...drag(), style }) }
}
