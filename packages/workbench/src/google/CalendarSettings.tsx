import {
	type CalendarDescriptor,
	Card,
	CardContent,
	CardHeader,
	CardTitle,
	calendarColorClasses,
	cn,
	FailureAlert,
	Switch,
} from "@remit/ui";
import { useId, useState } from "react";
import { ALICE, GOOGLE_CALENDARS, HIDDEN_AT_GOOGLE } from "./family";
import { SettingsShell } from "./SettingsShell";
import { BeforeGoogle } from "./SignIn";

function CalendarRow({
	calendar,
	on: first,
	problem,
}: {
	calendar: CalendarDescriptor;
	on: boolean;
	problem?: string;
}) {
	const id = useId();
	const [on, setOn] = useState(first);
	const says =
		on && calendar.readOnly ? "You can look, but not change anything." : "";
	return (
		<div className="flex min-h-11 items-center gap-3 py-2">
			<span
				aria-hidden="true"
				className={cn(
					"size-3.5 shrink-0 rounded-md",
					calendarColorClasses(calendar.color).solid,
				)}
			/>
			<label htmlFor={id} className="min-w-0 flex-1 text-sm">
				<span className="block truncate">{calendar.name}</span>
				{says && <span className="block text-muted-foreground">{says}</span>}
				{on && problem && (
					<span className="block text-destructive">{problem}</span>
				)}
			</label>
			<Switch id={id} checked={on} onCheckedChange={setOn} />
		</div>
	);
}

/** The app's other cards on this page stay as they are, under this one. */
export function CalendarSettings({
	signInEnded = false,
	unreadable,
}: {
	signInEnded?: boolean;
	/** The calendar that Google wouldn't let Remit read. */
	unreadable?: string;
}) {
	const [atGoogle, setAtGoogle] = useState(false);
	const [ended, setEnded] = useState(signInEnded);
	if (atGoogle)
		return (
			<BeforeGoogle
				account={ALICE}
				task="Sign in again"
				onExit={() => setAtGoogle(false)}
				onGoogle={() => {
					setAtGoogle(false);
					setEnded(false);
				}}
			/>
		);
	return (
		<SettingsShell at="calendars">
			<Card>
				<CardHeader>
					<CardTitle>
						<h3>Google Calendar</h3>
					</CardTitle>
					<p className="text-sm text-muted-foreground wrap-anywhere">{ALICE}</p>
				</CardHeader>
				<CardContent>
					{ended && (
						<FailureAlert
							className="mb-3"
							title="Google ended the sign-in."
							error="Sign in again to go on."
							onRetry={() => setAtGoogle(true)}
							retryLabel="Sign in again"
						/>
					)}
					<div className="divide-y divide-border">
						{GOOGLE_CALENDARS.map((calendar) => (
							<CalendarRow
								key={calendar.id}
								calendar={calendar}
								on
								problem={
									calendar.id === unreadable
										? "Google didn't let Remit look at this calendar. You see its events as they were yesterday."
										: undefined
								}
							/>
						))}
						{HIDDEN_AT_GOOGLE.map((calendar) => (
							<CalendarRow key={calendar.id} calendar={calendar} on={false} />
						))}
					</div>
				</CardContent>
			</Card>
		</SettingsShell>
	);
}
