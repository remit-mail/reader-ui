import type { ReactNode } from "react";
import { AuthCard } from "./auth-card.js";
import { AuthHero } from "./auth-hero.js";
import { Card, CardContent } from "./ui/card.js";

export interface McpPermission {
	scope: string;
	description: string;
}

export interface McpPageError {
	message: string;
	fix: string;
	reportUrl: string;
}

/** Where the app lists the connected apps. The connector may have another address. */
export const connectedAppsUrl = (appUrl: string): string =>
	new URL("/settings/connected-apps", appUrl).href;

export interface McpPageProps {
	heading: string;
	intro?: ReactNode;
	children: ReactNode;
}

export function McpPage({ heading, intro, children }: McpPageProps) {
	return (
		<AuthCard>
			<AuthHero wordmark="remit" tagline="Connect an app to your mail" />
			<main>
				<Card>
					<CardContent className="flex flex-col gap-4">
						<div className="flex flex-col gap-1">
							<h2 className="text-lg font-semibold text-foreground">
								{heading}
							</h2>
							{intro && (
								<p className="text-dense text-muted-foreground">{intro}</p>
							)}
						</div>
						{children}
					</CardContent>
				</Card>
			</main>
		</AuthCard>
	);
}
