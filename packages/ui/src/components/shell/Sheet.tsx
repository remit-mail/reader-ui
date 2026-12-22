import { type ReactNode, useEffect, useRef, useState } from "react"

import { cn } from "#lib/cn"
import { useModalFocus } from "#lib/use-modal-focus"

// A phone sheet. It slides up from the bottom to half height. Swiping its handle up
// opens it to full height; swiping down, Escape or a tap on the page behind closes it.
export function Sheet({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  const [full, setFull] = useState(false)
  const start = useRef(0)
  const sheet = useRef<HTMLDivElement>(null)
  useModalFocus(sheet, true)
  useEffect(() => {
    const escape = (event: KeyboardEvent) => event.key === "Escape" && onClose()
    window.addEventListener("keydown", escape)
    return () => window.removeEventListener("keydown", escape)
  }, [])

  return (
    <div className="absolute inset-0 z-30">
      <button type="button" aria-label={`Close ${title}`} className="absolute inset-0 bg-scrim" onClick={onClose} />
      <div
        ref={sheet}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        tabIndex={-1}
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
        <h2 className="px-5 pb-2 font-title">{title}</h2>
        <div className="min-h-0 flex-1 overflow-y-auto px-3 pb-6">{children}</div>
      </div>
    </div>
  )
}
