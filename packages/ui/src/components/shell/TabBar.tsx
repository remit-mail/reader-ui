import type { ComponentType } from "react"

import { cn } from "#lib/cn"

export type Tab = {
  label: string
  icon: ComponentType<{ className?: string }>
  current?: boolean
  disabled?: boolean
  href?: string
  onClick?: () => void
}

export type PrimaryAction = { label: string; icon: ComponentType; onClick: () => void }

const tabClass =
  "flex flex-1 flex-col items-center gap-0.5 rounded-md py-1.5 text-[11px] text-muted-foreground aria-[current=page]:text-foreground aria-disabled:opacity-60"

// The floating tab bar that replaces the sidebar on phones and portrait tablets. It is
// fixed just above the bottom edge whatever the content's height, so the content keeps
// bottom padding to clear it. The caller hides it from the width where the sidebar
// shows, through className. It also holds the app's primary action, the last item in
// the bar, so the action moves with the bar whatever rule hides it.
export function TabBar({ tabs, action, className }: { tabs: Tab[]; action?: PrimaryAction; className: string }) {
  return (
    <nav
      aria-label="Sections"
      className={cn("fixed inset-x-4 bottom-4 z-10 flex justify-around gap-1 rounded-lg bg-card p-1 shadow-float", className)}
    >
      {tabs.map((tab) => {
        const body = (
          <>
            <tab.icon className="size-5" aria-hidden="true" />
            {tab.label}
          </>
        )
        return tab.href ? (
          <a key={tab.label} href={tab.href} className={tabClass}>
            {body}
          </a>
        ) : (
          <button
            key={tab.label}
            type="button"
            aria-current={tab.current ? "page" : undefined}
            aria-disabled={tab.disabled || undefined}
            onClick={tab.onClick}
            className={tabClass}
          >
            {body}
          </button>
        )
      })}
      {action && (
        <button
          type="button"
          onClick={action.onClick}
          className="flex flex-1 flex-col items-center gap-0.5 rounded-md bg-primary py-1.5 text-[11px] text-primary-foreground [&_svg]:size-5"
        >
          <action.icon />
          {action.label}
        </button>
      )}
    </nav>
  )
}
