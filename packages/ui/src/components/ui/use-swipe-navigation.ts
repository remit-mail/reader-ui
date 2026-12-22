import { useDrag } from "@use-gesture/react"
import { type HTMLAttributes, type RefObject, useRef, useSyncExternalStore } from "react"

// How far a swipe travels before it counts, and how close to the element's left edge
// a swipe starts to count as "back".
const SWIPE_PX = 64
const EDGE_PX = 24

// While the page is zoomed in, a finger pans it.
export const isZoomed = () => (window.visualViewport?.scale ?? 1) > 1.01
export const subscribeToZoom = (notify: () => void) => {
  window.visualViewport?.addEventListener("resize", notify)
  return () => window.visualViewport?.removeEventListener("resize", notify)
}

// Swipes on an open item: left for the next item, right for the previous one, and from
// the left edge for back. Put `ref` and `bind()` on the item's element. Vertical moves
// and pinches stay with the browser, so the item still scrolls and zooms.
export function useSwipeNavigation({
  onNext,
  onPrevious,
  onBack,
}: {
  onNext?: () => void
  onPrevious?: () => void
  onBack?: () => void
}): {
  ref: RefObject<HTMLDivElement | null>
  bind: () => HTMLAttributes<HTMLElement>
} {
  const ref = useRef<HTMLDivElement>(null)
  const zoomed = useSyncExternalStore(subscribeToZoom, isZoomed, () => false)
  const drag = useDrag(
    ({ event, last, tap, initial: [x0], movement: [mx, my] }) => {
      // Only a finger swipes: a mouse drag on an open item selects its text. A move the
      // browser takes over, such as a scroll or a pinch, ends in pointercancel.
      if (!last || tap || event.type !== "pointerup" || (event as PointerEvent).pointerType !== "touch") return
      if (Math.abs(mx) < SWIPE_PX || Math.abs(mx) < Math.abs(my)) return
      const fromEdge = x0 - ref.current!.getBoundingClientRect().left < EDGE_PX
      if (mx > 0 && fromEdge && onBack) onBack()
      else if (mx > 0) onPrevious?.()
      else onNext?.()
    },
    // Without pointer capture, a tap still clicks the link under the finger.
    { axis: "x", filterTaps: true, enabled: !zoomed, pointer: { capture: false, keys: false } }
  )
  return { ref, bind: () => ({ ...drag(), style: { touchAction: zoomed ? "auto" : "pan-y pinch-zoom" } }) }
}
