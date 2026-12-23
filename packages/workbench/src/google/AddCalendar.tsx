import { Button, SidePanel } from "@remit/ui";
import { CalendarPlus } from "@remit/ui/icons";
import { type ReactNode, useRef } from "react";
import { ALICE, TOUCH } from "./family";
import { tickEveryBox } from "./SignIn";

function Way({
	title,
	children,
	action,
}: {
	title: string;
	children: ReactNode;
	action: ReactNode;
}) {
	return (
		<section className="space-y-2 border-b border-border pb-5 last:border-b-0">
			<h3 className="text-sm font-label">{title}</h3>
			<div className="space-y-2 text-sm text-muted-foreground">{children}</div>
			{action}
		</section>
	);
}

/** The app's "Add calendar" panel. Its form of today opens from the second button. */
export function AddCalendar({
	connected = false,
}: {
	/** This person already signed in with Google. */
	connected?: boolean;
}) {
	const top = useRef<HTMLDivElement>(null);
	return (
		<SidePanel
			open
			onClose={() => undefined}
			title="Add calendar"
			initialFocus={top}
		>
			<div ref={top} tabIndex={-1} className="grid gap-4 outline-none">
				{connected && (
					<Way
						title={ALICE}
						action={
							<Button variant="secondary" className={TOUCH}>
								Choose calendars
							</Button>
						}
					>
						<p>3 of your 5 Google calendars show here.</p>
					</Way>
				)}
				<Way
					title={connected ? "Another Google account" : "Google Calendar"}
					action={
						<Button
							variant={connected ? "secondary" : "default"}
							className={TOUCH}
						>
							Sign in with Google
						</Button>
					}
				>
					{!connected && (
						<p>
							All your calendars show here, and you can change your events. You
							do this once.
						</p>
					)}
					<p>{tickEveryBox(["Calendar"])}</p>
				</Way>
				<Way
					title="Any other calendar"
					action={
						<Button variant="secondary" className={TOUCH}>
							<CalendarPlus />
							Use its address
						</Button>
					}
				>
					<p>
						Such as one from a school or a club. You can look at it here, but
						not change it.
					</p>
				</Way>
			</div>
		</SidePanel>
	);
}
