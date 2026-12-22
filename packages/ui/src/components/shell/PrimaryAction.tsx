import type { ComponentType } from "react"

import { Button } from "#components/ui/button"

// The app's big primary action, such as "New message". It sits in the top bar; on a
// phone it moves to the tab bar, so the caller hides this button there through className.
export type PrimaryAction = { label: string; icon: ComponentType; onClick: () => void }

export function PrimaryActionButton({ action, className }: { action: PrimaryAction; className: string }) {
  return (
    <Button className={className} onClick={action.onClick}>
      <action.icon /> {action.label}
    </Button>
  )
}
