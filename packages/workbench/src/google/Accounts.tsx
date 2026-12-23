import {
	Button,
	ConfirmAction,
	ConfirmPrompt,
	FailureAlert,
	RowActions,
	SenderAvatar,
	Switch,
} from "@remit/ui";
import {
	CalendarDays,
	CalendarOff,
	CalendarPlus,
	Trash,
} from "@remit/ui/icons";
import { type ReactNode, useId, useState } from "react";
import { ALICE, SERVICES, type Service, SORTER, TOUCH } from "./family";
import { SettingsShell } from "./SettingsShell";
import { BeforeGoogle, SORTER_QUESTION, WhatSorterGets } from "./SignIn";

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

const AddGoogleCalendar = ({ onClick }: { onClick: () => void }) => (
	<Button variant="secondary" className={`${TOUCH} mt-2`} onClick={onClick}>
		<CalendarPlus />
		Add Google Calendar
	</Button>
);

const serviceSays = (
	{ id, says }: (typeof SERVICES)[number],
	on: Service[],
): string => {
	if (on.includes(id)) return says;
	return id === "Calendar"
		? "Off. Your events are kept, but they don't show."
		: "Off. Your mail stays here, and nothing new comes in.";
};

const CONNECTOR = {
	google: "Google",
	"app password": "Gmail",
	none: "Google Calendar",
};

/**
 * The app's `AccountHealthCard` without its marks. On a phone the address has a
 * line of its own.
 */
function AccountCard({
	connector,
	checked,
	manage,
	onRemove,
}: {
	connector: string;
	checked: string;
	manage: boolean;
	onRemove: () => void;
}) {
	return (
		<div className="flex items-center gap-3 rounded-md border border-border bg-card px-3 py-3">
			<SenderAvatar name="Alice" />
			<div className="min-w-0 flex-1 text-xs text-muted-foreground">
				<p className="text-dense font-semibold text-foreground">Alice</p>
				<p className="wrap-anywhere">{ALICE}</p>
				<p>
					{connector} · {checked}
				</p>
			</div>
			<RowActions
				actions={manage ? [{ label: "Manage", onClick: () => undefined }] : []}
				destructive={{
					label: "Remove account",
					iconOnly: true,
					icon: <Trash className="size-3.5" />,
					onClick: onRemove,
				}}
			/>
		</div>
	);
}

/**
 * The switches are the app's `AccountServiceToggles` with plainer words and a
 * button under Calendar. Both go into that part, so Microsoft gets them too.
 * A service that Google hasn't shared yet has a button and no switch.
 * Turning a service off removes nothing, so it asks nothing. The last one asks
 * about removing the account, as the app does now.
 */
export function Accounts({
	mail: firstMail,
	signIn: firstSignIn,
	on: first = [],
	shared: firstShared = first,
	openChanges = 0,
	sorter: firstAnswer,
	mailOffered = false,
	asks: opened,
}: AccountsProps) {
	const [asks, setAsks] = useState(opened);
	const [mail, setMail] = useState(firstMail);
	const [on, setOn] = useState(first);
	const [sorter, setSorter] = useState(firstAnswer);
	const [signIn, setSignIn] = useState(firstSignIn);
	const [shared, setShared] = useState(firstShared);
	const [atGoogle, setAtGoogle] = useState<
		"Sign in again" | "Add Google Calendar"
	>();
	const ended = signIn === "ended";
	const turn = (service: Service, turnedOn: boolean) => {
		const next = turnedOn
			? [...on, service]
			: on.filter((id) => id !== service);
		if (next.length === 0) return setAsks("remove");
		setOn(next);
	};
	if (atGoogle)
		return (
			<BeforeGoogle
				task={atGoogle}
				account={ALICE}
				offered={
					mail === "google" || mailOffered ? ["Mail", "Calendar"] : ["Calendar"]
				}
				choose={mail === "app password" && mailOffered}
				onExit={() => setAtGoogle(undefined)}
				onGoogle={(services) => {
					if (atGoogle === "Add Google Calendar") {
						setShared(services);
						setOn(services);
					}
					if (services.includes("Mail")) setMail("google");
					setSignIn("works");
					setAtGoogle(undefined);
				}}
			/>
		);
	const hasCalendar =
		mail === "google" ? shared.includes("Calendar") : signIn !== "none";
	return (
		<SettingsShell at="accounts">
			<div className="space-y-2">
				<AccountCard
					connector={CONNECTOR[mail]}
					checked={
						ended && mail !== "app password"
							? "last checked yesterday"
							: "checked 2 minutes ago"
					}
					manage={mail !== "none"}
					onRemove={() => setAsks("remove")}
				/>
				{ended && (
					<FailureAlert
						title="Google ended the sign-in."
						error={[
							"Sign in again to go on.",
							mail === "google" && "This happens after a new Google password.",
							openChanges > 0 && "Your changes are kept until then.",
							mail === "app password" && "Your mail still works.",
						]
							.filter(Boolean)
							.join(" ")}
						onRetry={() => setAtGoogle("Sign in again")}
						retryLabel="Sign in again"
					/>
				)}
				{mail === "google" && (
					<Card>
						{SERVICES.map((service) =>
							shared.includes(service.id) ? (
								<SwitchRow
									key={service.id}
									label={service.id}
									says={serviceSays(service, on)}
									on={on.includes(service.id)}
									onChange={(turnedOn) => turn(service.id, turnedOn)}
								>
									{service.id === "Calendar" && <ChooseCalendars />}
								</SwitchRow>
							) : (
								<div key={service.id} className="py-3 text-sm last:pb-0">
									<p className="font-medium">{service.id}</p>
									<p className="text-muted-foreground">{service.says}</p>
									<AddGoogleCalendar
										onClick={() => setAtGoogle("Add Google Calendar")}
									/>
								</div>
							),
						)}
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
										onConfirm={() => setSignIn("none")}
									/>
								)}
							</div>
						</div>
					</Card>
				)}
				{signIn === "none" && (
					<Card>
						<div>
							{mailOffered && (
								<p className="text-sm">
									Sign in with Google to see your calendar here too. Then this
									account doesn't need its app password any more.
								</p>
							)}
							<div className={mailOffered ? "" : "[&>button]:mt-0"}>
								<AddGoogleCalendar
									onClick={() => setAtGoogle("Add Google Calendar")}
								/>
							</div>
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
						{!hasCalendar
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
