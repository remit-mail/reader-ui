import {
	Alert,
	AlertDescription,
	AlertTitle,
	AuthCard,
	AuthHero,
	Button,
	Card,
	CardContent,
} from "@remit/ui";
import { Info } from "@remit/ui/icons";
import { useCallback, useEffect, useState } from "react";
import { AppShellSkeleton } from "../components/layout/AppShellSkeleton";

/**
 * What a tab shows instead of the app until a sign-out is finished. It tries at
 * once, again when the connection is back, and when the person asks.
 */
export const SigningOut = ({ end }: { end: () => Promise<void> }) => {
	const [failed, setFailed] = useState(false);
	const attempt = useCallback(() => {
		end().catch(() => setFailed(true));
	}, [end]);

	useEffect(() => {
		attempt();
		window.addEventListener("online", attempt);
		return () => window.removeEventListener("online", attempt);
	}, [attempt]);

	if (!failed) return <AppShellSkeleton />;
	return (
		<AuthCard>
			<AuthHero />
			<Card>
				<CardContent className="flex flex-col gap-4">
					<Alert role="status">
						<Info aria-hidden="true" />
						<AlertTitle>You signed out</AlertTitle>
						<AlertDescription>
							Remit can't reach the server now. You can sign in again as soon as
							it can.
						</AlertDescription>
					</Alert>
					<Button onClick={attempt}>Try again</Button>
				</CardContent>
			</Card>
		</AuthCard>
	);
};
