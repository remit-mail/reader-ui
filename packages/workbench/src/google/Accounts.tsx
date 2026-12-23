import {
	AccountHealthCard,
	Button,
	ConfirmAction,
	ConfirmPrompt,
	FailureAlert,
	RowActions,
	Switch,
} from "@remit/ui";
import { CalendarDays, CalendarOff, Trash } from "@remit/ui/icons";
import { type ReactNode, useId, useState } from "react";
import { ALICE, SERVICES, type Service, SORTER, TOUCH } from "./family";
import { SettingsShell } from "./SettingsShell";
import { SORTER_QUESTION, WhatSorterGets } from "./SignIn";

const waiting = (changes: number): string =>
	changes === 1 ? "1 calendar change" : `${changes} calendar changes`;

export interface AccountsProps {
	/** How its mail comes in, if it does. */
	mail: "google" | "app password" | "none";
	/** It has a sign-in with Google, which works or which Google ended. */
	signIn: "none" | "works" | "ended";
	/** Services that are on. */
	on?: Service[];
	/** Services Google was asked for at the last sign-in. */
	shared?: Service[];
	/** Calendar changes that Google doesn't have yet. */
	openChanges?: number;
	/** Another company sorts mail here, and this was the answer about it. */
	sorter?: "yes" | "no";
	/** Google takes over the mail too, so the app password can go. */
	mailOffered?: boolean;
	/** The question that is open. */
	asks?: "remove" | "sorter";
}

function SwitchRow({
	label,
	says,
	on,
	onChange,
	children,
}: {
	label: string;
	says: string;
	on: boolean;
	onChange: (on: boolean) => void;
	children?: ReactNode;
}) {
	const id = useId();
	return (
		<div className="py-3 first:pt-0 last:pb-0">
			<div className="flex items-center gap-3">
				<label htmlFor={id} className="min-w-0 flex-1">
					<span className="block text-sm font-medium">{label}</span>
					<span className="block text-sm text-muted-foreground">{says}</span>
				</label>
				<Switch id={id} checked={on} onCheckedChange={onChange} />
			</div>
			{on && children}
		</div>
	);
}

const Card = ({ children }: { children: ReactNode }) => (
	<section className="divide-y divide-border rounded-md border border-border bg-card px-3 py-3">
		{children}
	</section>
);

const ChooseCalendars = () => (
	<Button variant="secondary" className={`${TOUCH} mt-2`}>
		<CalendarDays />
		Choose calendars
	</Button>
);

const serviceSays = (
	{ id, says }: (typeof SERVICES)[number],
	{ on, shared }: { on: Service[]; shared: Service[] },
): string => {
	if (on.includes(id)) return says;
	if (!shared.includes(id)) return `${says} You sign in with Google first.`;
	return id === "Calendar"
		? "Off. Your events stay here, and nothing new comes in."
		: "Off. Your mail stays here, and nothing new comes in.";
};

const CONNECTOR = {
	google: "Google",
	"app password": "Gmail",
	none: "Google Calendar",
};

/**
 * The switches are the app's `AccountServiceToggles` with plainer words and a
 * button under Calendar. Both go into that part, so Microsoft gets them too.
 * Turning a service off removes nothing, so it asks nothing. The last one asks
 * about removing the account, as the app does now.
 */
export function Accounts({
	mail,
	signIn,
	on: first = [],
	shared = first,
	openChanges = 0,
	sorter: firstAnswer,
	mailOffered = false,
	asks: opened,
}: AccountsProps) {
	const [asks, setAsks] = useState(opened);
	const [on, setOn] = useState(first);
	const [sorter, setSorter] = useState(firstAnswer);
	const ended = signIn === "ended";
	const turn = (service: Service, turnedOn: boolean) => {
		// Google's page opens, and the switch moves when the person is back.
		if (turnedOn && !shared.includes(service)) return;
		const next = turnedOn
			? [...on, service]
			: on.filter((id) => id !== service);
		if (next.length === 0) return setAsks("remove");
		setOn(next);
	};
	return (
		<SettingsShell at="accounts">
			<div className="space-y-2">
				<AccountHealthCard
					label="Alice"
					email={ALICE}
					connector={CONNECTOR[mail]}
					syncLabel={
						ended && mail !== "app password"
							? "last checked yesterday"
							: "checked 2 minutes ago"
					}
					state={ended ? "error" : "healthy"}
					trailing={
						<RowActions
							actions={[{ label: "Manage", onClick: () => undefined }]}
							destructive={{
								label: "Remove account",
								iconOnly: true,
								icon: <Trash className="size-3.5" />,
								onClick: () => setAsks("remove"),
							}}
						/>
					}
				/>
				{ended && (
					<FailureAlert
						title={
							mail === "app password"
								? "Google ended the sign-in for your calendar."
								: "Google ended the sign-in."
						}
						error={[
							"This happens after a new Google password. Sign in again to go on.",
							mail === "app password" && "Your mail still works.",
							openChanges > 0 &&
								`${waiting(openChanges)} ${openChanges === 1 ? "goes" : "go"} to Google after that.`,
						]
							.filter(Boolean)
							.join(" ")}
						onRetry={() => undefined}
						retryLabel="Sign in again"
					/>
				)}
				{mail === "google" && (
					<Card>
						{SERVICES.map((service) => (
							<SwitchRow
								key={service.id}
								label={service.id}
								says={serviceSays(service, { on, shared })}
								on={on.includes(service.id)}
								onChange={(turnedOn) => turn(service.id, turnedOn)}
							>
								{service.id === "Calendar" && <ChooseCalendars />}
							</SwitchRow>
						))}
						{sorter && (
							<SwitchRow
								label={`${SORTER.name} helps sort this mail`}
								says={`${SORTER.name} is another company. It gets part of each new mail.`}
								on={sorter === "yes"}
								onChange={(turnedOn) =>
									turnedOn ? setAsks("sorter") : setSorter("no")
								}
							/>
						)}
					</Card>
				)}
				{mail !== "google" && signIn !== "none" && (
					<Card>
						<div className="space-y-2">
							<p className="text-sm font-medium">Google Calendar</p>
							<div className="flex flex-wrap items-start gap-2 [&_button]:h-11 desktop:[&_button]:h-8 [&>*]:mt-0 [&>div]:max-w-none [&>div]:basis-full">
								<ChooseCalendars />
								{mail === "app password" && (
									<ConfirmAction
										label="Stop using it"
										icon={<CalendarOff />}
										description={[
											"Your Google calendars go from Remit. Your mail stays, and nothing changes at Google.",
											openChanges > 0 &&
												`${waiting(openChanges)} may not have reached Google.`,
										]
											.filter(Boolean)
											.join(" ")}
										confirmLabel="Stop using it"
										destructive
										onConfirm={() => undefined}
									/>
								)}
							</div>
						</div>
					</Card>
				)}
				{signIn === "none" && (
					<Card>
						<div className="space-y-2">
							<p className="text-sm">
								Sign in with Google to see your calendar here too.
								{mailOffered &&
									" Then this account doesn't need its app password any more."}
							</p>
							<Button className={TOUCH}>Sign in with Google</Button>
						</div>
					</Card>
				)}
			</div>
			<ConfirmPrompt
				isOpen={asks === "remove"}
				title="Remove this account?"
				confirmLabel="Remove"
				destructive
				onConfirm={() => setAsks(undefined)}
				onCancel={() => setAsks(undefined)}
			>
				<p className="text-sm font-medium wrap-anywhere">{ALICE}</p>
				<ul className="list-outside list-disc space-y-1 pl-5 text-sm text-muted-foreground">
					<li>
						{signIn === "none"
							? "Its mail goes from Remit."
							: mail === "none"
								? "Its calendars go from Remit."
								: "Its mail and calendars go from Remit."}
					</li>
					<li>Nothing changes at Google.</li>
					{openChanges > 0 && (
						<li className="font-medium text-foreground">
							{waiting(openChanges)} may not have reached Google.
						</li>
					)}
				</ul>
				{signIn !== "none" && (
					<p className="text-sm text-muted-foreground">
						Google keeps Remit on{" "}
						<a
							href="https://myaccount.google.com/connections"
							target="_blank"
							rel="noreferrer"
							className="text-primary underline underline-offset-4"
						>
							its list of apps
						</a>
						. You can take it off there.
					</p>
				)}
			</ConfirmPrompt>
			<ConfirmPrompt
				isOpen={asks === "sorter"}
				title={SORTER_QUESTION.title}
				description={SORTER_QUESTION.says}
				confirmLabel={SORTER_QUESTION.yes}
				cancelLabel={SORTER_QUESTION.no}
				onConfirm={() => {
					setSorter("yes");
					setAsks(undefined);
				}}
				onCancel={() => setAsks(undefined)}
			>
				<div className="grid gap-4 text-sm">
					<WhatSorterGets />
				</div>
			</ConfirmPrompt>
		</SettingsShell>
	);
}
