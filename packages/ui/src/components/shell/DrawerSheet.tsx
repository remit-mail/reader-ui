import { Drawer } from "@base-ui/react/drawer"
import { type ReactElement, type ReactNode, type RefObject, useRef, useState } from "react"

import { Button } from "#components/ui/button"
import { XIcon } from "#fabric-icons"
import { cn } from "#lib/cn"

// Fabric's new Sheet, from its branch sheet-follows-finger, with one addition: `tall`.
// It takes the place of Sheet.tsx once that branch has landed here.
//
// A phone sheet that follows the finger, as tall as its content. A tap opens it, and so
// does a swipe up on `pull`. A swipe down, a tap on the page behind, Close, Escape or
// Android's Back closes it. The title row stays in place while the content scrolls.
// Focus starts on the sheet, which raises no keyboard, or on initialFocus. It stays
// inside while the sheet is open, and goes back to what opened it.
// It fills its nearest positioned parent.
export function DrawerSheet({
  title,
  open,
  onOpen,
  onClose,
  pull,
  tall = false,
  actions,
  initialFocus,
  children,
}: {
  title: string
  open: boolean
  /** A swipe up on `pull` opens the sheet. */
  onOpen?: () => void
  onClose: () => void
  /**
   * What a finger swipes up to open the sheet, such as the tab bar. It stays in its place
   * on the page. The sheet then keeps to 65% of the screen, within reach of the thumb.
   */
  pull?: ReactElement
  /**
   * For a long list, such as every folder. The sheet opens at 65% of the screen, and
   * scrolling its list first lifts the sheet to the top of the screen and then goes on
   * through the list. That is one scroll by the browser, so nothing in it jumps.
   */
  tall?: boolean
  /** Buttons in the title row, beside Close. */
  actions?: ReactNode
  /** What takes the focus first, such as the Cancel button of a question. */
  initialFocus?: RefObject<HTMLElement | null>
  children: ReactNode
}) {
  const [frame, setFrame] = useState<HTMLDivElement | null>(null)
  const sheet = useRef<HTMLDivElement>(null)
  const card = useRef<HTMLDivElement>(null)

  const handle = <span className="block h-1 w-10 rounded-full bg-muted-foreground/40" aria-hidden="true" />

  // The scroller rests at two places, set by the browser's own scroll snapping: 0 is 65%
  // of the screen, and the sheet's own top is full height.
  const switchHeight = () => {
    const top = card.current!.offsetTop
    const scroller = card.current!.parentElement!
    scroller.scrollTo({ top: scroller.scrollTop < top - 1 ? top : 0, behavior: "smooth" })
  }

  const titleRow = (
    <>
      <Drawer.Title className="min-w-0 flex-1 truncate text-base font-title">{title}</Drawer.Title>
      {actions && <div className="flex shrink-0 items-center gap-1">{actions}</div>}
      <Drawer.Close render={<Button variant="ghost" size="icon" className="size-11" aria-label="Close" />}>
        <XIcon />
      </Drawer.Close>
    </>
  )

  return (
    <Drawer.Root open={open} modal="trap-focus" onOpenChange={(next) => (next ? onOpen?.() : onClose())}>
      {/* Base UI hides the swipe area from screen readers; here it holds real controls. */}
      {pull && (
        <Drawer.SwipeArea aria-hidden={undefined} role={undefined}>
          {pull}
        </Drawer.SwipeArea>
      )}
      <div ref={setFrame} className="pointer-events-none absolute inset-0 z-30 overflow-clip">
        <Drawer.Portal container={frame}>
          <Drawer.Backdrop className="pointer-events-auto absolute inset-0 bg-scrim opacity-[calc(1-var(--drawer-swipe-progress))] transition-opacity duration-300 data-ending-style:opacity-0 data-starting-style:opacity-0 motion-reduce:transition-none" />
          <Drawer.VirtualKeyboardProvider>
            <Drawer.Viewport className="@container-size absolute inset-0 flex items-end pb-[var(--drawer-keyboard-inset,0px)]">
              {/* The slide in and out sits in `translate`, apart from the finger's movement in
                  `transform`. Base UI measures `transform` as a swipe up starts, and a slide
                  halfway there would put the sheet's edge off the finger. */}
              <Drawer.Popup
                ref={sheet}
                initialFocus={initialFocus ?? sheet}
                aria-modal="true"
                className={cn(
                  "flex w-full flex-col outline-none",
                  tall
                    ? "relative h-[65cqh]"
                    : "pointer-events-auto rounded-t-xl bg-card pb-[env(safe-area-inset-bottom,0px)] shadow-float",
                  !tall && (pull ? "max-h-[65%]" : "max-h-[calc(100%-1rem)]"),
                  "[transform:translateY(var(--drawer-swipe-movement-y))] transition-[translate,transform] duration-300 ease-[ease] motion-reduce:transition-none",
                  "data-starting-style:[translate:0_100%] data-ending-style:[translate:0_100%] data-ending-style:duration-[calc(var(--drawer-swipe-strength)*300ms)]"
                )}
              >
                {tall ? (
                  // The popup is the 65% that shows, so Base UI keeps its edge at the finger.
                  // The scroller stands on the same foot and reaches to the top of the screen.
                  // The empty part above the sheet lets a tap through to the page behind.
                  <div className="absolute inset-x-0 bottom-0 h-[calc(100cqh-1rem)] snap-y snap-mandatory overflow-y-auto overscroll-contain rounded-t-xl [scrollbar-width:none]">
                    <div className="h-[calc(35cqh-1rem)] snap-start" aria-hidden="true" />
                    <Drawer.Content
                      ref={card}
                      className="pointer-events-auto min-h-full snap-start rounded-t-xl bg-card pb-[calc(1.5rem+env(safe-area-inset-bottom,0px))] shadow-float"
                    >
                      <div className="sticky top-0 z-10 flex items-center gap-1 bg-card pt-4 pr-2 pb-1 pl-5 select-none">
                        <button
                          type="button"
                          aria-label="Change height"
                          onClick={switchHeight}
                          className="absolute top-0 left-1/2 flex h-7 w-24 -translate-x-1/2 justify-center rounded-md pt-2 outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset"
                        >
                          {handle}
                        </button>
                        {titleRow}
                      </div>
                      <div className="px-3">{children}</div>
                    </Drawer.Content>
                  </div>
                ) : (
                  <>
                    <div className="relative flex shrink-0 touch-none items-center gap-1 pt-4 pr-2 pb-1 pl-5 select-none">
                      <div className="absolute top-2 left-1/2 -translate-x-1/2">{handle}</div>
                      {titleRow}
                    </div>
                    <Drawer.Content className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-3 pb-6">{children}</Drawer.Content>
                  </>
                )}
              </Drawer.Popup>
            </Drawer.Viewport>
          </Drawer.VirtualKeyboardProvider>
        </Drawer.Portal>
      </div>
    </Drawer.Root>
  )
}
