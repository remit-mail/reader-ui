import { Drawer } from "@base-ui/react/drawer"
import type { BaseUIEvent } from "@base-ui/react/types"
import { cn } from "#lib/cn"
import { XIcon } from "#fabric-icons"
import { type ReactElement, type ReactNode, type RefObject, type TouchEvent, useRef, useState } from "react"

import { Button } from "#components/ui/button"

// A phone sheet that follows the finger, as tall as its content. A tap opens it, and so
// does a swipe up on `pull`. A swipe down, a tap on the page behind, Close, Escape or
// Android's Back closes it. The title row stays in place while the content scrolls.
// Focus starts on the sheet, which raises no keyboard, or on initialFocus. It stays
// inside while the sheet is open, and goes back to what opened it.
// It fills its nearest positioned parent.
export function Sheet({
  title,
  open,
  onOpen,
  onClose,
  onClosed,
  pull,
  actions,
  initialFocus,
  children,
}: {
  title: string
  open: boolean
  /** A swipe up on `pull` opens the sheet. */
  onOpen?: () => void
  onClose: () => void
  /** The sheet has slid out, so a caller that mounts it per opening can unmount it. */
  onClosed?: () => void
  /**
   * What a finger swipes up to open the sheet, such as the tab bar. It stays in its place
   * on the page. The sheet then keeps to 65% of the screen, within reach of the thumb.
   */
  pull?: ReactElement
  /** Buttons in the title row, beside Close. */
  actions?: ReactNode
  /** What takes the focus first, such as the Cancel button of a question. */
  initialFocus?: RefObject<HTMLElement | null>
  children: ReactNode
}) {
  const [frame, setFrame] = useState<HTMLDivElement | null>(null)
  const sheet = useRef<HTMLDivElement>(null)
  // Base UI follows whichever touch comes first in the list, and any that moves or lifts
  // counts. The finger that starts a swipe keeps it.
  const finger = useRef<number>(undefined)
  const ownFingerOnly = (event: BaseUIEvent<TouchEvent>) => {
    if (!Array.from(event.changedTouches).some((touch) => touch.identifier === finger.current)) event.preventBaseUIHandler()
  }
  // The first move of a swipe up opens the sheet, and Base UI puts it under the finger only at
  // the next one. A finger that rests in between would see it slide all the way up and drop
  // back, so while the finger is down the sheet waits for it below the edge. The lift is heard
  // on what the finger touched: React hears none once that has left the page.
  const [held, setHeld] = useState(false)
  const hold = ({ target, touches }: TouchEvent) => {
    const { identifier } = touches[0]
    finger.current = identifier
    setHeld(true)
    const lifted = new AbortController()
    const lift = (event: Event) => {
      if (!Array.from((event as globalThis.TouchEvent).changedTouches).some((touch) => touch.identifier === identifier)) return
      lifted.abort()
      setHeld(false)
    }
    for (const type of ["touchend", "touchcancel"]) target.addEventListener(type, lift, { signal: lifted.signal })
  }

  return (
    <Drawer.Root
      // It opens once its frame is there, so a sheet that mounts open slides in too.
      open={open && frame !== null}
      modal="trap-focus"
      onOpenChange={(next) => (next ? onOpen?.() : onClose())}
      onOpenChangeComplete={(isOpen) => !isOpen && onClosed?.()}
    >
      {/* A swipe that starts on any button in `pull` must bring the sheet up. Base UI starts none
          over a button and has no option for it. It looks up what is under the finger as the
          touch starts, so for the length of that one event the bar's own buttons step aside. */}
      {pull && (
        <div
          onTouchStartCapture={(event) => event.currentTarget.setAttribute("data-touch-start", "")}
          onTouchStart={(event) => event.currentTarget.removeAttribute("data-touch-start")}
          className="data-touch-start:[&_:is(a,button)]:pointer-events-none"
        >
          {/* Base UI hides the swipe area from screen readers; here it holds real controls,
              and a mouse only clicks them. */}
          <Drawer.SwipeArea
            aria-hidden={undefined}
            role={undefined}
            onPointerDown={(event) => event.preventBaseUIHandler()}
            onTouchStart={(event) => {
              if (event.touches.length > 1) event.preventBaseUIHandler()
              else hold(event)
            }}
            onTouchMove={(event) => {
              ownFingerOnly(event)
              if (event.touches[0].identifier !== finger.current) event.preventBaseUIHandler()
            }}
            onTouchEnd={ownFingerOnly}
            onTouchCancel={ownFingerOnly}
          >
            {pull}
          </Drawer.SwipeArea>
        </div>
      )}
      <div ref={setFrame} className="pointer-events-none absolute inset-0 z-30 overflow-clip">
        <Drawer.Portal container={frame}>
          {/* It also covers the page under a dialog, and catches a second tap while the sheet slides out. */}
          <Drawer.Backdrop
            forceRender
            className={cn(
              "pointer-events-auto! absolute inset-0 bg-scrim opacity-[calc(1-var(--drawer-swipe-progress))] transition-opacity duration-300 data-ending-style:opacity-0 data-starting-style:opacity-0 motion-reduce:transition-none",
              held && "not-data-swiping:opacity-0 not-data-swiping:transition-none"
            )}
          />
          <Drawer.VirtualKeyboardProvider>
            <Drawer.Viewport className="absolute inset-0 flex items-end pb-[var(--drawer-keyboard-inset,0px)]">
              {/* The slide in and out sits in `translate`, apart from the finger's movement in
                  `transform`. Base UI measures `transform` as a swipe up starts, and a slide
                  halfway there would put the sheet's edge off the finger. */}
              <Drawer.Popup
                ref={sheet}
                initialFocus={initialFocus ?? sheet}
                aria-modal="true"
                inert={!open}
                className={cn(
                  "pointer-events-auto flex w-full flex-col rounded-t-xl bg-card pb-[env(safe-area-inset-bottom,0px)] shadow-float outline-none",
                  pull ? "max-h-[65%]" : "max-h-[calc(100%-1rem)]",
                  "[transform:translateY(var(--drawer-swipe-movement-y))] transition-[translate,transform] duration-300 ease-[ease] motion-reduce:transition-none",
                  "data-starting-style:[translate:0_100%] data-ending-style:[translate:0_100%] data-ending-style:duration-[calc(var(--drawer-swipe-strength)*300ms)]",
                  held && "not-data-swiping:[translate:0_100%] not-data-swiping:transition-none"
                )}
              >
                <div className="relative flex shrink-0 touch-none items-center gap-1 pt-4 pr-2 pb-1 pl-5 select-none">
                  <span className="absolute top-2 left-1/2 h-1 w-10 -translate-x-1/2 rounded-full bg-muted-foreground/40" aria-hidden="true" />
                  <Drawer.Title className="min-w-0 flex-1 truncate text-base font-title">{title}</Drawer.Title>
                  {actions && <div className="flex shrink-0 items-center gap-1">{actions}</div>}
                  <Drawer.Close render={<Button variant="ghost" size="icon" className="size-11" aria-label="Close" />}>
                    <XIcon />
                  </Drawer.Close>
                </div>
                {/* The foot fades, so a list that goes on never looks finished. It clears for the keyboard's focus.
                    A new title brings new content, which starts at its top. */}
                <Drawer.Content key={title} className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-3 pb-12 not-has-[:focus-visible]:mask-b-from-[calc(100%-3rem)]">
                  {children}
                </Drawer.Content>
              </Drawer.Popup>
            </Drawer.Viewport>
          </Drawer.VirtualKeyboardProvider>
        </Drawer.Portal>
      </div>
    </Drawer.Root>
  )
}
