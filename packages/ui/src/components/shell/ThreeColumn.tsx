import { PanelLeftCloseIcon, PanelLeftOpenIcon } from "#fabric-icons"
import { type CSSProperties, type ReactNode, useEffect, useRef, useState } from "react"

import { Button } from "#components/ui/button"
import { cn } from "#lib/cn"

import { resizable, storeCollapsed, storedCollapsed, storedWidth } from "./pane.js"

// The three-column layout's list and open item; the app's sidebar is the first column.
// The viewer drags the list's edge to resize it, and collapses it to a strip with one
// toggle. Both persist per viewer under `name` (see pane.ts). The list never takes more
// than half the width it has, so the open item always keeps the other half; a saved
// width that is too wide for this screen comes back once there is room. On a phone or a portrait
// tablet it shows the list alone, or the open item alone; the item brings its own back
// control.
export function ThreeColumn({
  listTitle,
  name,
  defaultListWidth,
  minListWidth,
  list,
  item,
  empty,
}: {
  listTitle: string
  name: string
  defaultListWidth: number
  minListWidth: number
  list: ReactNode
  item: ReactNode | null
  empty: ReactNode
}) {
  const [collapsed, setCollapsed] = useState(() => storedCollapsed(name))
  const pane = useRef<HTMLElement>(null)
  const handle = useRef<HTMLDivElement>(null)

  const collapse = (next: boolean) => {
    storeCollapsed(name, next)
    setCollapsed(next)
  }

  useEffect(() => {
    if (collapsed) return
    const column = pane.current!
    return resizable(handle.current!, {
      name,
      edge: "end",
      min: minListWidth,
      max: () => column.parentElement!.clientWidth / 2,
      width: () => column.getBoundingClientRect().width,
      apply: (w) => column.style.setProperty("--list-w", `${w}px`),
    })
  }, [collapsed, name, minListWidth])

  return (
    <div className="flex h-full min-h-0">
      <section
        ref={pane}
        aria-label={listTitle}
        style={{ "--list-w": `${storedWidth(name) ?? defaultListWidth}px` } as CSSProperties}
        className={cn(
          "relative flex min-h-0 w-full flex-col desktop:shrink-0",
          collapsed ? "desktop:w-12 desktop:items-center" : "desktop:w-[min(var(--list-w),50%)]",
          item !== null && "hidden desktop:flex"
        )}
      >
        <div className={cn("hidden h-10 shrink-0 items-center gap-2 px-4 desktop:flex", collapsed && "px-0")}>
          {!collapsed && <h2 className="min-w-0 flex-1 truncate font-label text-sm">{listTitle}</h2>}
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label={collapsed ? `Expand ${listTitle}` : `Collapse ${listTitle}`}
            aria-expanded={!collapsed}
            onClick={() => collapse(!collapsed)}
          >
            {collapsed ? <PanelLeftOpenIcon /> : <PanelLeftCloseIcon />}
          </Button>
        </div>
        <div className={cn("flex min-h-0 flex-1 flex-col", collapsed && "desktop:hidden")}>{list}</div>
        {!collapsed && (
          <div
            ref={handle}
            role="separator"
            aria-orientation="vertical"
            aria-label={`Resize ${listTitle}`}
            tabIndex={0}
            className="pane-handle -right-1 hidden desktop:block"
          />
        )}
      </section>
      <div
        className={cn(
          "min-h-0 min-w-0 flex-1 overflow-y-auto bg-card desktop:rounded-tl-xl",
          item === null && "hidden desktop:block"
        )}
      >
        {item ?? empty}
      </div>
    </div>
  )
}
