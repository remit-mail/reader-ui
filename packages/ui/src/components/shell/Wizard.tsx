import { AlertCircleIcon, CheckIcon, XIcon } from "#fabric-icons"
import { type ReactNode, useState } from "react"

import { Button } from "#components/ui/button"
import { Spinner } from "#components/ui/spinner"
import { cn } from "#lib/cn"

import { Sheet } from "./Sheet.js"

export type WizardStep = {
  title: string
  description: string
  optional?: boolean
  /** The step is marked on the step list while this is non-empty. */
  errors?: string[]
  /** Why the step can't be opened now, such as one that waits for an earlier step. */
  blockedReason?: string
}

// A full-screen flow of numbered steps. Users move forward, back, or jump to any step.
// The last step's button finishes the flow; while finishBlockedReason is set it stays
// disabled and says why. Exit closes at once, without asking. The caller holds the
// draft and drops it in onExit. It fills its parent, which places it on the page.
// The step's content scrolls; the header and the buttons stay in view.
export function Wizard({
  title,
  steps,
  activeStep,
  onStepChange,
  onExit,
  finish,
  finishBlockedReason,
  actions,
  children,
}: {
  /** The page header of the flow, such as "New project". */
  title: string
  steps: WizardStep[]
  activeStep: number
  /** Users move forward, back, or jump to any step. */
  onStepChange: (index: number) => void
  /**
   * Closes at once, without asking, and drops the draft. Leave it out where there is
   * no page to go back to, such as the first page of onboarding.
   */
  onExit?: () => void
  /** The last step's button, such as "Create". */
  finish?: { label: string; onFinish: () => void; pending?: boolean }
  /** While set, the finish button stays disabled and shows this reason. */
  finishBlockedReason?: string
  /**
   * The active step's own buttons, in place of Back, Next and finish. Use it for a step
   * whose button does more than move on, such as testing a connection.
   */
  actions?: ReactNode
  /** The fields of the active step. */
  children: ReactNode
}) {
  const [stepsOpen, setStepsOpen] = useState(false)
  const step = steps[activeStep]
  const last = activeStep === steps.length - 1
  const failed = (s: WizardStep) => (s.errors?.length ?? 0) > 0

  // The step list: beside the content on a wide screen, in a sheet on a phone.
  const stepList = (inSheet: boolean) =>
    steps.map((s, index) => {
      const hasErrors = failed(s)
      return (
        <li key={s.title}>
          <button
            type="button"
            disabled={!!s.blockedReason}
            onClick={() => {
              onStepChange(index)
              if (inSheet) setStepsOpen(false)
            }}
            aria-current={index === activeStep ? "step" : undefined}
            className={cn(
              "flex w-full gap-3 rounded-md p-2 text-left enabled:hover:bg-muted disabled:text-muted-foreground",
              index === activeStep && "bg-card shadow-soft"
            )}
          >
            <span aria-hidden className="flex shrink-0 items-center gap-1">
              <span
                className={cn(
                  "grid size-6 place-content-center rounded-md border text-xs",
                  index === activeStep && "border-primary bg-primary text-primary-foreground",
                  hasErrors && "border-destructive bg-destructive/10 text-destructive"
                )}
              >
                {index + 1}
              </span>
              {hasErrors && <AlertCircleIcon className="size-3.5 text-destructive" />}
            </span>
            <span className="flex min-w-0 flex-col">
              <span className="text-sm font-label">
                <span className="sr-only">Step {index + 1}: </span>
                {s.title} {s.optional && <span className="text-xs text-faint">Optional</span>}
                {hasErrors && <span className="sr-only">, has errors</span>}
              </span>
              <span className="text-xs text-muted-foreground">{s.blockedReason ?? s.description}</span>
            </span>
          </button>
        </li>
      )
    })

  return (
    <div className="@container relative flex min-h-0 flex-1 flex-col bg-background">
      <header className="flex items-center gap-3 px-6 py-1 desktop:py-3">
        <span className="text-sm text-muted-foreground">{title}</span>
        <Button
          variant="ghost"
          size="sm"
          className="h-11 text-muted-foreground desktop:h-7 @lg:hidden"
          aria-haspopup="dialog"
          onClick={() => setStepsOpen(true)}
        >
          <span>
            Step {activeStep + 1} of {steps.length}
            <span className="sr-only"> · {step.title}</span>
          </span>
          {steps.some(failed) && <AlertCircleIcon className="text-destructive" aria-label="Some steps have errors" />}
        </Button>
        {onExit && (
          <Button variant="ghost" size="sm" className="ml-auto h-11 desktop:h-7" onClick={onExit}>
            <XIcon /> Exit
          </Button>
        )}
      </header>
      <div className="flex min-h-0 flex-1 flex-col @lg:flex-row">
        <ol className="hidden w-72 shrink-0 flex-col gap-1 overflow-y-auto p-4 @lg:flex">{stepList(false)}</ol>
        <section className="flex min-h-0 min-w-0 flex-1 flex-col">
          <div className="flex min-h-0 flex-1 flex-col gap-6 overflow-y-auto p-6">
            <div>
              <h2 className="text-lg font-title">{step.title}</h2>
              <p className="text-sm text-muted-foreground">{step.description}</p>
            </div>
            {children}
          </div>
          <footer className="flex shrink-0 flex-wrap items-center gap-3 px-6 py-4 **:data-[slot=button]:min-h-11 desktop:**:data-[slot=button]:min-h-0">
            {actions ?? (
              <>
                {activeStep > 0 && (
                  <Button variant="secondary" onClick={() => onStepChange(activeStep - 1)}>
                    Back
                  </Button>
                )}
                {!last && <Button onClick={() => onStepChange(activeStep + 1)}>Next</Button>}
                {last && finish && (
                  <>
                    <Button disabled={!!finishBlockedReason || finish.pending} onClick={finish.onFinish}>
                      {finish.pending ? <Spinner /> : <CheckIcon />} {finish.label}
                    </Button>
                    {finishBlockedReason && <span className="text-sm text-muted-foreground">{finishBlockedReason}</span>}
                  </>
                )}
              </>
            )}
          </footer>
        </section>
      </div>
      <Sheet title="Steps" open={stepsOpen} onClose={() => setStepsOpen(false)}>
        <ol className="flex flex-col gap-1">{stepList(true)}</ol>
      </Sheet>
    </div>
  )
}
