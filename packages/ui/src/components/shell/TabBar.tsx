import { Drawer } from "@base-ui/react/drawer"
import { ChevronUpIcon } from "#fabric-icons"
import type { ComponentType } from "react"

import { cn } from "#lib/cn"

export type Tab = {
  /** Names a tab whose label changes, so it stays the same button under a finger. */
  id?: string
  label: string
  icon: ComponentType<{ className?: string }>
  current?: boolean
  disabled?: boolean
  href?: string
  onClick?: () => void
  /** The tab opens the `Sheet` the bar pulls up, and shows an up arrow. It needs no `onClick`. */
  opens?: boolean
}

export type PrimaryAction = { label: string; icon: ComponentType; onClick: () => void }

const tabClass =
  "flex min-w-0 flex-1 flex-col items-center gap-0.5 rounded-md py-1.5 text-[11px] text-muted-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring aria-[current=page]:text-foreground aria-disabled:opacity-60"

// The floating tab bar that replaces the sidebar on phones and portrait tablets. It is
// fixed just above the bottom edge and the phone's home bar whatever the content's height, so the content keeps
// bottom padding to clear it. The caller hides it from the width where the sidebar
// shows, through className. It also holds the app's primary action, the last item in
// the bar, so the action moves with the bar whatever rule hides it. The action is as wide as its
// label, and the tabs share the rest. A bar that pulls up a sheet shows a handle line on
// its top edge.
export function TabBar({
  label = "Sections",
  tabs,
  action,
  handle = false,
  className,
}: {
  /** What the bar holds, for screen readers. */
  label?: string
  tabs: Tab[]
  action?: PrimaryAction
  /** A sheet comes up from the bar. */
  handle?: boolean
  className: string
}) {
  return (
    <nav
      aria-label={label}
      className={cn("fixed inset-x-4 bottom-[max(1rem,env(safe-area-inset-bottom,0px))] z-10 flex justify-around gap-1 rounded-lg bg-card p-1 shadow-float", handle && "pt-2.5", className)}
    >
      {handle && (
        <span className="absolute top-1 left-1/2 h-1 w-10 -translate-x-1/2 rounded-full bg-muted-foreground/40" aria-hidden="true" />
      )}
      {tabs.map((tab) => {
        const body = (
          <>
            <tab.icon className="size-5" aria-hidden="true" />
            <span className="flex max-w-full items-center gap-0.5 px-0.5">
              <span className="truncate">{tab.label}</span>
              {tab.opens && <ChevronUpIcon className="size-3 shrink-0" aria-hidden="true" />}
            </span>
          </>
        )
        const TabButton = tab.opens && !tab.disabled ? Drawer.Trigger : "button"
        return tab.href && !tab.disabled ? (
          <a key={tab.id ?? tab.label} href={tab.href} className={tabClass}>
            {body}
          </a>
        ) : (
          <TabButton
            key={tab.id ?? tab.label}
            type="button"
            aria-current={tab.current ? "page" : undefined}
            aria-disabled={tab.disabled || undefined}
            onClick={tab.disabled ? undefined : tab.onClick}
            className={tabClass}
          >
            {body}
          </TabButton>
        )
      })}
      {action && (
        <button
          type="button"
          onClick={action.onClick}
          className="flex min-w-20 shrink-0 flex-col items-center gap-0.5 rounded-md bg-primary px-2 py-1.5 text-[11px] whitespace-nowrap text-primary-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-card [&_svg]:size-5"
        >
          <action.icon />
          {action.label}
        </button>
      )}
    </nav>
  )
}
