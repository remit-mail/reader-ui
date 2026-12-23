import { Drawer } from "@base-ui/react/drawer"
import { cn } from "#lib/cn"
import { XIcon } from "#fabric-icons"
import { type ReactElement, type ReactNode, type RefObject, useRef, useState } from "react"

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

  return (
    <Drawer.Root
      // It opens once its frame is there, so a sheet that mounts open slides in too.
      open={open && frame !== null}
      modal="trap-focus"
      onOpenChange={(next) => (next ? onOpen?.() : onClose())}
      onOpenChangeComplete={(isOpen) => !isOpen && onClosed?.()}
    >
      {/* Base UI hides the swipe area from screen readers; here it holds real controls. */}
      {pull && (
        <Drawer.SwipeArea
          aria-hidden={undefined}
          role={undefined}
          // Base UI starts no swipe while the finger is over a button or a scrolling list, and
          // `pull` is a bar of buttons under a list. While a finger is down an empty layer
          // covers both, so the swipe starts with the touch and a quick flick counts. It is
          // gone before the browser sends the tap, so a tap still reaches its button.
          onTouchStartCapture={(event) => event.currentTarget.setAttribute("data-touched", "")}
          onTouchEndCapture={(event) => event.currentTarget.removeAttribute("data-touched")}
          onTouchCancelCapture={(event) => event.currentTarget.removeAttribute("data-touched")}
          className="data-touched:after:fixed data-touched:after:inset-0 data-touched:after:z-20"
        >
          {pull}
        </Drawer.SwipeArea>
      )}
      <div ref={setFrame} className="pointer-events-none absolute inset-0 z-30 overflow-clip">
        <Drawer.Portal container={frame}>
          <Drawer.Backdrop className="pointer-events-auto absolute inset-0 bg-scrim opacity-[calc(1-var(--drawer-swipe-progress))] transition-opacity duration-300 data-ending-style:opacity-0 data-starting-style:opacity-0 motion-reduce:transition-none" />
          <Drawer.VirtualKeyboardProvider>
            <Drawer.Viewport className="absolute inset-0 flex items-end pb-[var(--drawer-keyboard-inset,0px)]">
              {/* The slide in and out sits in `translate`, apart from the finger's movement in
                  `transform`. Base UI measures `transform` as a swipe up starts, and a slide
                  halfway there would put the sheet's edge off the finger. */}
              <Drawer.Popup
                ref={sheet}
                initialFocus={initialFocus ?? sheet}
                aria-modal="true"
                className={cn(
                  "pointer-events-auto flex w-full flex-col rounded-t-xl bg-card pb-[env(safe-area-inset-bottom,0px)] shadow-float outline-none",
                  pull ? "max-h-[65%]" : "max-h-[calc(100%-1rem)]",
                  "[transform:translateY(var(--drawer-swipe-movement-y))] transition-[translate,transform] duration-300 ease-[ease] motion-reduce:transition-none",
                  "data-starting-style:[translate:0_100%] data-ending-style:[translate:0_100%] data-ending-style:duration-[calc(var(--drawer-swipe-strength)*300ms)]"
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
                {/* The foot fades, so a list that goes on never looks finished. */}
                <Drawer.Content className="min-h-0 flex-1 overflow-y-auto overscroll-contain mask-b-from-[calc(100%-3rem)] px-3 pb-12">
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
