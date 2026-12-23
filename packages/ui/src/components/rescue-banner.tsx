import { ShieldCheck } from "../icons.js";
import { Alert, AlertDescription, AlertTitle } from "./ui/alert.js";
import { Button } from "./ui/button.js";

export interface RescueBannerProps {
	/** How many messages in this folder look safe to rescue. */
	count: number;
	onReview: () => void;
}

const plural = (n: number): string => (n === 1 ? "message" : "messages");

/**
 * Entry call-to-action shown atop a Spam folder when some messages look safe.
 * Plain language only — no talk of authentication, scores or rules.
 */
export function RescueBanner({ count, onReview }: RescueBannerProps) {
	return (
		<Alert role="status" className="*:[svg]:text-success">
			<ShieldCheck aria-hidden="true" />
			<AlertTitle>{`${count} ${plural(count)} here may not be spam`}</AlertTitle>
			<AlertDescription>
				<div>They're from senders we can verify.</div>
				<Button size="sm" onClick={onReview} className="mt-2">
					{"Review & rescue"}
				</Button>
			</AlertDescription>
		</Alert>
	);
}
