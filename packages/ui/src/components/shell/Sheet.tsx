import { Dialog } from "@base-ui/react/dialog"
import { cn } from "#lib/cn"
import { type ReactNode, type RefObject, useRef, useState } from "react"

// A phone sheet. It slides up from the bottom to half height. Swiping its handle up
// opens it to full height; swiping down, Escape or a tap on the page behind closes it.
// Focus starts on the sheet, which raises no keyboard, or on initialFocus. It stays
// inside while the sheet is open, and goes back to what opened it.
export function Sheet({
  title,
  onClose,
  initialFocus,
  children,
}: {
  title: string
  onClose: () => void
  /** What takes the focus first, such as the Cancel button of a question. */
  initialFocus?: RefObject<HTMLElement | null>
  children: ReactNode
}) {
  const [full, setFull] = useState(false)
  const [frame, setFrame] = useState<HTMLDivElement | null>(null)
  const start = useRef(0)
  const sheet = useRef<HTMLDivElement>(null)

  return (
    <Dialog.Root open modal="trap-focus" disablePointerDismissal onOpenChange={(open) => !open && onClose()}>
      <div ref={setFrame} className="absolute inset-0 z-30">
        <button type="button" tabIndex={-1} aria-label={`Close ${title}`} className="absolute inset-0 bg-scrim" onClick={onClose} />
        <Dialog.Portal container={frame}>
          <Dialog.Popup
            ref={sheet}
            initialFocus={initialFocus ?? sheet}
            aria-modal="true"
            className={cn(
              "absolute inset-x-0 bottom-0 flex flex-col rounded-t-xl bg-card shadow-float outline-none transition-[height] duration-200 animate-in slide-in-from-bottom motion-reduce:transition-none",
              full ? "h-[calc(100%-1rem)]" : "h-1/2"
            )}
          >
            <div
              className="flex touch-none justify-center py-3"
              onPointerDown={(event) => (start.current = event.clientY)}
              onPointerUp={(event) => {
                const moved = event.clientY - start.current
                if (moved < -30) setFull(true)
                if (moved > 30) full ? setFull(false) : onClose()
              }}
            >
              <span className="h-1 w-10 rounded-full bg-muted-foreground/40" aria-hidden="true" />
            </div>
            <Dialog.Title className="px-5 pb-2 font-title">{title}</Dialog.Title>
            <div className="min-h-0 flex-1 overflow-y-auto px-3 pb-6">{children}</div>
          </Dialog.Popup>
        </Dialog.Portal>
      </div>
    </Dialog.Root>
  )
}
