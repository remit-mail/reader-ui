import {
	Alert,
	AlertDescription,
	AlertTitle,
	AuthCard,
	AuthHero,
	Button,
} from "@remit/ui";
import { TriangleAlert } from "@remit/ui/icons";

export interface SessionRateLimitedProps {
	onRetry: () => void;
	onReport: () => void;
}

/**
 * The session could not be checked because the server is throttling this
 * address. Shown instead of the sign-in screen, which would claim a sign-out
 * that never happened (#441). The limits are keyed by IP, so a household, an
 * office, a VPN exit or a handful of open tabs all spend one budget — the copy
 * says so, because otherwise a single user cannot explain what they did wrong.
 */
export const SessionRateLimited = ({
	onRetry,
	onReport,
}: SessionRateLimitedProps) => (
	<AuthCard>
		<AuthHero />
		<div className="flex flex-col gap-4 rounded-lg border border-border bg-card p-7 shadow-lg">
			<Alert className="*:[svg]:text-warning">
				<TriangleAlert aria-hidden="true" />
				<AlertTitle>Too many requests from this address</AlertTitle>
				<AlertDescription>
					The server is limiting requests from your network address, so it could
					not check whether you are signed in. You have not been signed out.
				</AlertDescription>
			</Alert>
			<p className="text-dense text-muted-foreground">
				Wait a minute and try again. Everyone behind the same address — other
				people on this network, and every tab you have open — shares one limit.
			</p>
			<Button onClick={onRetry}>Try again</Button>
			<Button variant="ghost" size="sm" onClick={onReport}>
				Report an issue
			</Button>
		</div>
	</AuthCard>
);
