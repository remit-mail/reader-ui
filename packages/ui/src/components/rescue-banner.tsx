import { ShieldCheck, X } from "../icons.js";
import {
	Alert,
	AlertAction,
	AlertDescription,
	AlertTitle,
} from "./ui/alert.js";
import { Button } from "./ui/button.js";

export interface RescueBannerProps {
	/** How many messages in this folder look safe to rescue. */
	count: number;
	onReview: () => void;
	onDismiss?: () => void;
	/** Override the call-to-action label. */
	actionLabel?: string;
}

const plural = (n: number): string => (n === 1 ? "message" : "messages");

/**
 * Entry call-to-action shown atop a Spam folder when some messages look safe.
 * Plain language only — no talk of authentication, scores or rules.
 */
export function RescueBanner({
	count,
	onReview,
	onDismiss,
	actionLabel = "Review & rescue",
}: RescueBannerProps) {
	return (
		<Alert role="status" className="*:[svg]:text-success">
			<ShieldCheck aria-hidden="true" />
			<AlertTitle>{`${count} ${plural(count)} here may not be spam`}</AlertTitle>
			<AlertDescription>
				<div>They're from senders we can verify.</div>
				<Button size="sm" onClick={onReview} className="mt-2">
					{actionLabel}
				</Button>
			</AlertDescription>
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
