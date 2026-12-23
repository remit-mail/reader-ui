import type { ReactNode } from "react"

import { cn } from "#lib/cn"

// A table on a wide screen and a stack of cards on a phone. On a phone each row
// becomes a card: the primary cell leads it, the summary cell sits beside it, and
// every other cell shows its column's name above or beside its value. The header
// stays for screen readers only. Give each cell data-label with its column's name
// and data-phone="primary" or "summary" for the two leading cells.
export function CardTable({ className, children }: { className?: string; children: ReactNode }) {
  return (
    <div
      data-slot="card-table"
      className={cn(
        "w-full overflow-x-auto rounded-lg border bg-card",
        "max-sm:overflow-visible max-sm:border-0 max-sm:bg-transparent",
        "max-sm:[&_table]:block max-sm:[&_thead]:sr-only",
        "max-sm:[&_tbody]:grid max-sm:[&_tbody]:gap-2",
        "max-sm:[&_tbody_tr]:grid max-sm:[&_tbody_tr]:grid-cols-[minmax(0,1fr)_auto] max-sm:[&_tbody_tr]:gap-x-3 max-sm:[&_tbody_tr]:rounded-lg max-sm:[&_tbody_tr]:border max-sm:[&_tbody_tr]:bg-card max-sm:[&_tbody_tr]:p-3",
        "max-sm:[&_tbody_td]:col-span-full max-sm:[&_tbody_td]:flex max-sm:[&_tbody_td]:min-w-0 max-sm:[&_tbody_td]:items-baseline max-sm:[&_tbody_td]:justify-between max-sm:[&_tbody_td]:gap-4 max-sm:[&_tbody_td]:px-0 max-sm:[&_tbody_td]:py-1.5 max-sm:[&_tbody_td]:text-left max-sm:[&_tbody_td]:whitespace-normal max-sm:[&_tbody_td]:wrap-anywhere",
        "max-sm:[&_tbody_td]:before:flex-none max-sm:[&_tbody_td]:before:text-xs max-sm:[&_tbody_td]:before:text-muted-foreground max-sm:[&_tbody_td]:before:content-[attr(data-label)]",
        "max-sm:[&_tbody_td:empty]:hidden",
        "max-sm:[&_tbody_td[data-phone]]:pt-0 max-sm:[&_tbody_td[data-phone]]:pb-2 max-sm:[&_tbody_td[data-phone]]:before:content-none",
        "max-sm:[&_tbody_td[data-phone=primary]]:col-span-1 max-sm:[&_tbody_td[data-phone=primary]]:-order-2 max-sm:[&_tbody_td[data-phone=primary]]:font-medium",
        "max-sm:[&_tbody_td[data-phone=summary]]:col-start-2 max-sm:[&_tbody_td[data-phone=summary]]:col-end-3 max-sm:[&_tbody_td[data-phone=summary]]:-order-1 max-sm:[&_tbody_td[data-phone=summary]]:justify-end",
        className
      )}
    >
      {children}
    </div>
  )
}
