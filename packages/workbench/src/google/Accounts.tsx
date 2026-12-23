import {
	Button,
	ConfirmPrompt,
	RowActions,
	SenderAvatar,
	Switch,
} from "@remit/ui";
import { CalendarDays, CalendarPlus, Trash } from "@remit/ui/icons";
import { type ReactNode, useId, useState } from "react";
import { ALICE, SERVICES, type Service, SORTER, TOUCH } from "./family";
import { SettingsShell } from "./SettingsShell";
import { BeforeGoogle, SORTER_QUESTION, WhatSorterGets } from "./SignIn";

export interface AccountsProps {
	/** How its mail comes in. */
	mail: "google" | "app password";
	/** Another company sorts mail here, and this was the answer about it. */
	sorter?: "yes" | "no";
	/** The question that is open. */
	asks?: "sorter";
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
};

function AccountCard({ connector }: { connector: string }) {
	return (
		<div className="flex items-center gap-3 rounded-md border border-border bg-card px-3 py-3">
			<SenderAvatar name="Alice" />
			<div className="min-w-0 flex-1 text-xs text-muted-foreground">
				<p className="text-dense font-semibold text-foreground">Alice</p>
				<p className="wrap-anywhere">{ALICE}</p>
				<p>{connector} · checked 2 minutes ago</p>
			</div>
			<RowActions
				actions={[{ label: "Manage", onClick: () => undefined }]}
				destructive={{
					label: "Remove account",
					iconOnly: true,
					icon: <Trash className="size-3.5" />,
					onClick: () => undefined,
				}}
			/>
		</div>
	);
}

/**
 * What comes after the app's own account settings: Google brings the mail too,
 * so the app password can go, and another company may help to sort that mail.
 */
export function Accounts({
	mail: firstMail,
	sorter: firstAnswer,
	asks: opened,
}: AccountsProps) {
	const [asks, setAsks] = useState(opened);
	const [mail, setMail] = useState(firstMail);
	const [on, setOn] = useState<Service[]>(
		firstMail === "google" ? ["Mail", "Calendar"] : [],
	);
	const [sorter, setSorter] = useState(firstAnswer);
	const [atGoogle, setAtGoogle] = useState(false);
	if (atGoogle)
		return (
			<BeforeGoogle
				task="Add Google Calendar"
				account={ALICE}
				offered={["Mail", "Calendar"]}
				choose
				onExit={() => setAtGoogle(false)}
				onGoogle={(services) => {
					setOn(services);
					if (services.includes("Mail")) setMail("google");
					setAtGoogle(false);
				}}
			/>
		);
	return (
		<SettingsShell at="accounts">
			<div className="space-y-2">
				<AccountCard connector={CONNECTOR[mail]} />
				{mail === "google" && (
					<Card>
						{SERVICES.map((service) => (
							<SwitchRow
								key={service.id}
								label={service.id}
								says={serviceSays(service, on)}
								on={on.includes(service.id)}
								onChange={(turnedOn) =>
									setOn((now) =>
										turnedOn
											? [...now, service.id]
											: now.filter((id) => id !== service.id),
									)
								}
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
				{mail === "app password" && (
					<Card>
						{on.includes("Calendar") ? (
							<>
								<p className="text-sm font-medium">Google Calendar</p>
								<ChooseCalendars />
							</>
						) : (
							<div>
								<p className="text-sm">
									Sign in with Google to see your calendar here too. Then this
									account doesn't need its app password any more.
								</p>
								<Button
									variant="secondary"
									className={`${TOUCH} mt-2`}
									onClick={() => setAtGoogle(true)}
								>
									<CalendarPlus />
									Add Google Calendar
								</Button>
							</div>
						)}
					</Card>
				)}
			</div>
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
