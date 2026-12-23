"use client"

import { type ReactNode, useId, useState } from "react"

import { Button } from "#components/ui/button"
import { Field, FieldDescription, FieldError, FieldLabel } from "#components/ui/field"
import { Input } from "#components/ui/input"
import { Spinner } from "#components/ui/spinner"
import { cn } from "#lib/cn"

// A confirmation in place of the button that starts it, with no overlay. With
// confirmText, the user types it to arm the confirm button, as a delete asks for the
// item's name. The caller runs the action; its refusal shows in place, under the buttons.
export function ConfirmAction({
  label,
  icon,
  description,
  confirmText,
  confirmLabel,
  destructive = false,
  pending = false,
  error,
  open,
  onOpenChange,
  onConfirm,
}: {
  /** The button that starts it, such as "Delete project". */
  label: string
  icon?: ReactNode
  /** What happens, in one sentence. Shown once the user starts. */
  description: string
  /** Text the user types to arm the confirm button, such as the project name. Omit it for a plain confirm. */
  confirmText?: string
  /** Such as "Delete Website". */
  confirmLabel: string
  /** Red. Only for one-way actions. */
  destructive?: boolean
  pending?: boolean
  /** The server's refusal, shown in place under the buttons. */
  error?: string
  /** Shows the question while true, for a caller that has to know. */
  open?: boolean
  onOpenChange?: (open: boolean) => void
  onConfirm: () => void
}) {
  const id = useId()
  const [opened, setOpened] = useState(false)
  const confirming = open ?? opened
  const setConfirming = (next: boolean) => {
    setOpened(next)
    onOpenChange?.(next)
  }
  const [cancelled, setCancelled] = useState(false)
  const [typed, setTyped] = useState("")

  if (!confirming)
    return (
      // Focus comes back here after a cancel, as the button that had it is gone.
      <Button
        variant={destructive ? "destructive" : "secondary"}
        className="justify-self-start"
        autoFocus={cancelled}
        onClick={() => setConfirming(true)}
      >
        {icon} {label}
      </Button>
    )

  const cancel = () => {
    setConfirming(false)
    setCancelled(true)
    setTyped("")
  }

  return (
    <div
      className={cn("grid max-w-md gap-3 rounded-lg border p-4", destructive && "border-destructive/40")}
      onKeyDown={(event) => {
        if (event.key !== "Escape") return
        // This Escape is spent here, so a panel around it stays open.
        event.stopPropagation()
        cancel()
      }}
    >
      {confirmText === undefined ? (
        <p className="text-sm text-muted-foreground">{description}</p>
      ) : (
        <Field>
          <FieldLabel htmlFor={id}>Type "{confirmText}" to confirm</FieldLabel>
          <FieldDescription>{description}</FieldDescription>
          <Input id={id} placeholder={confirmText} value={typed} autoFocus onChange={(event) => setTyped(event.target.value)} />
        </Field>
      )}
      <div className="flex flex-wrap gap-2">
        <Button
          variant={destructive ? "destructive" : "default"}
          disabled={pending || (confirmText !== undefined && typed !== confirmText)}
          onClick={onConfirm}
        >
          {pending && <Spinner />} {confirmLabel}
        </Button>
        <Button variant="secondary" autoFocus={confirmText === undefined} onClick={cancel}>
          Cancel
        </Button>
      </div>
      {error && <FieldError>{error}</FieldError>}
    </div>
  )
}
