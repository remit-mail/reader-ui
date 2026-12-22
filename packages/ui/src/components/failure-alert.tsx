import type { ComponentProps, ReactNode } from "react";
import { CircleAlert, X } from "../icons.js";
import { formatErrorMessage } from "../lib/error-message.js";
import { ButtonLink } from "./button-link.js";
import {
	Alert,
	AlertAction,
	AlertDescription,
	AlertTitle,
} from "./ui/alert.js";
import { Button } from "./ui/button.js";

export interface FailureAlertProps
	extends Omit<ComponentProps<typeof Alert>, "variant" | "title"> {
	/** What failed. */
	title: ReactNode;
	/** Why: the caught value, or a sentence. */
	error?: unknown;
	onRetry?: () => void;
	/** "Retry" unless the way forward is something else. */
	retryLabel?: string;
	/** A prefilled issue to file. */
	reportHref?: string;
	onDismiss?: () => void;
	/** Other ways out, after Retry. */
	children?: ReactNode;
}

/** A failure shown where it happened: what failed, why, and what to do next. */
export function FailureAlert({
	title,
	error,
	onRetry,
	retryLabel = "Retry",
	reportHref,
	onDismiss,
	children,
	...props
}: FailureAlertProps) {
	const hasWayOut = Boolean(onRetry || reportHref || children);
	return (
		<Alert variant="destructive" {...props}>
			<CircleAlert aria-hidden="true" />
			<AlertTitle className="min-w-0 wrap-anywhere">{title}</AlertTitle>
			{(error !== undefined || hasWayOut) && (
				<AlertDescription className="min-w-0 wrap-anywhere">
					{error !== undefined && <div>{formatErrorMessage(error)}</div>}
					{hasWayOut && (
						<div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-2">
							{onRetry && (
								<Button size="sm" variant="secondary" onClick={onRetry}>
									{retryLabel}
								</Button>
							)}
							{children}
							{reportHref && (
								<ButtonLink
									size="sm"
									variant="link"
									className="px-0 text-current"
									href={reportHref}
									target="_blank"
									rel="noopener noreferrer"
								>
									Report an issue
								</ButtonLink>
							)}
						</div>
					)}
				</AlertDescription>
			)}
			{onDismiss && (
				<AlertAction>
					<Button
						size="icon-sm"
						variant="ghost"
						aria-label="Dismiss"
						onClick={onDismiss}
					>
						<X />
					</Button>
				</AlertAction>
			)}
		</Alert>
	);
}
