import { ArrowDownIcon } from "#fabric-icons"
import type { ReactNode } from "react"
import PullToRefreshBase from "react-simple-pull-to-refresh"

import { Spinner } from "#components/ui/spinner"

// Pulling a list down from its top refreshes it. It fills its parent, which needs a
// height; put the scrolling element inside it.
export function PullToRefresh({ onRefresh, children }: { onRefresh: () => Promise<unknown>; children: ReactNode }) {
  return (
    <PullToRefreshBase
      onRefresh={onRefresh}
      backgroundColor="transparent"
      pullingContent={
        <div className="flex justify-center py-3 text-muted-foreground">
          <ArrowDownIcon className="size-5" aria-hidden="true" />
        </div>
      }
      refreshingContent={
        <div className="flex justify-center py-3">
          <Spinner />
        </div>
      }
    >
      <>{children}</>
    </PullToRefreshBase>
  )
}
