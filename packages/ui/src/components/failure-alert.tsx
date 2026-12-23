import type { ComponentProps, ReactNode } from "react";
import { CircleAlert, TriangleAlert, X } from "../icons.js";
import { cn } from "../lib/cn.js";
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

export type AlertSeverity = "error" | "warning";

const SEVERITIES = {
	error: { icon: CircleAlert, variant: "destructive", dismiss: "Dismiss" },
	warning: {
		icon: TriangleAlert,
		variant: "default",
		role: "status",
		className: "*:[svg]:text-warning",
		dismiss: "Dismiss warning",
	},
} as const;

/** What `FailureAlert` and the page banner both draw. */
export function SeverityAlert({
	severity,
	title,
	error,
	onRetry,
	retryLabel = "Retry",
	reportHref,
	onDismiss,
	children,
	className,
	...props
}: FailureAlertProps & { severity: AlertSeverity }) {
	const { icon: Icon, dismiss, ...look } = SEVERITIES[severity];
	const hasWayOut = Boolean(onRetry || reportHref || children);
	return (
		<Alert
			{...look}
			className={cn(
				"className" in look && look.className,
				onDismiss && "min-h-13 desktop:min-h-0",
				className,
			)}
			{...props}
		>
			<Icon aria-hidden="true" />
			<AlertTitle className="min-w-0 wrap-anywhere">{title}</AlertTitle>
			{(error !== undefined || hasWayOut) && (
				<AlertDescription className="min-w-0 wrap-anywhere">
					{error !== undefined && (
						// A long reason scrolls, so the way out stays on the screen.
						<div className="max-h-[30dvh] overflow-y-auto">
							{formatErrorMessage(error)}
						</div>
					)}
					{hasWayOut && (
						<div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-2">
							{onRetry && (
								<Button
									size="sm"
									variant="secondary"
									className="min-h-11 desktop:min-h-7"
									onClick={onRetry}
								>
									{retryLabel}
								</Button>
							)}
							{children}
							{reportHref && (
								<ButtonLink
									size="sm"
									variant="link"
									className="min-h-11 px-0 text-current desktop:min-h-7"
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
				<AlertAction className="top-1 right-1 desktop:top-2 desktop:right-2">
					<Button
						size="icon-sm"
						variant="ghost"
						className="size-11 desktop:size-7"
						aria-label={dismiss}
						onClick={onDismiss}
					>
						<X />
					</Button>
				</AlertAction>
			)}
		</Alert>
	);
}

/** A failure shown where it happened: what failed, why, and what to do next. */
export function FailureAlert(props: FailureAlertProps) {
	return <SeverityAlert severity="error" {...props} />;
}
