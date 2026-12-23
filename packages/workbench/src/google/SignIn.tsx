import {
	Button,
	Checkbox,
	CheckRow,
	ConnectorTile,
	FailureAlert,
	Field,
	FieldContent,
	FieldDescription,
	FieldLabel,
	Wizard,
} from "@remit/ui";
import { CalendarDays, Inbox, Mail } from "@remit/ui/icons";
import { type ReactNode, useState } from "react";
import {
	ALICE,
	ALICE_WORK,
	SERVICES,
	type Service,
	SORTER,
	TOUCH,
} from "./family";

/** What Google's page needs from the person, said before they get there. */
export const tickEveryBox = (services: Service[]): string =>
	`Google's page opens next. Tick every box there, or Remit can't show your ${services.map((service) => service.toLowerCase()).join(" and ")}.`;

const STEPS = ["Account", "Google", "Done"];

function Step({
	at,
	steps = STEPS,
	title,
	says,
	actions,
	children,
}: {
	at: number;
	steps?: string[];
	title: string;
	says: string;
	actions: ReactNode;
	children?: ReactNode;
}) {
	return (
		<div className="flex h-dvh flex-col font-sans text-foreground">
			<Wizard
				title="Add an account"
				activeStep={at}
				onStepChange={() => undefined}
				onExit={() => undefined}
				steps={steps.map((step, index) => {
					if (index === at) return { title, description: says };
					return index < at
						? { title: step, description: "Already done." }
						: {
								title: step,
								description: "",
								blockedReason: `Finish step ${at + 1} first.`,
							};
				})}
				actions={actions}
			>
				<div className="max-w-xl">{children}</div>
			</Wizard>
		</div>
	);
}

/** Without a Mail offer, Gmail still goes in with an app password. */
export function PickAccount({ offered }: { offered: Service[] }) {
	const [picked, setPicked] = useState("Google");
	const mail = offered.includes("Mail");
	const kinds = [
		{
			name: "Google",
			description: mail
				? "Gmail and Google Calendar. You sign in with Google."
				: "Google Calendar. You sign in with Google.",
			icon: <CalendarDays className="size-5" />,
		},
		{
			name: "Microsoft",
			description: "Outlook.com and Microsoft 365. You sign in with Microsoft.",
			icon: <Inbox className="size-5" />,
		},
		{
			name: "Another mail account",
			description: mail
				? "Such as iCloud, Fastmail or your own."
				: "Such as Gmail, iCloud, Fastmail or your own.",
			icon: <Mail className="size-5" />,
		},
	];
	return (
		<Step
			at={0}
			title="Which account do you want to add?"
			says="Choose where your mail or calendar is."
			actions={
				<Button className={TOUCH}>
					{picked === "Another mail account"
						? "Continue"
						: `Continue with ${picked}`}
				</Button>
			}
		>
			<div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
				{kinds.map((kind) => (
					<ConnectorTile
						key={kind.name}
						{...kind}
						selected={picked === kind.name}
						onSelect={() => setPicked(kind.name)}
					/>
				))}
			</div>
		</Step>
	);
}

/**
 * The rows are the app's `AccountServiceChoice` with plainer words. The words go
 * into `ACCOUNT_SERVICE_ROWS`, so Microsoft's step reads the same.
 */
export function ChooseServices({
	offered,
	refused = false,
}: {
	offered: Service[];
	/** The button was pressed with nothing ticked. */
	refused?: boolean;
}) {
	const [picked, setPicked] = useState(refused ? [] : offered);
	const [nothing, setNothing] = useState(refused);
	const choice = offered.length > 1;
	return (
		<Step
			at={1}
			title="Sign in with Google"
			says={
				choice
					? "Choose what you want to use in Remit."
					: "See and change your Google events in Remit."
			}
			actions={
				<>
					<Button variant="secondary" className={TOUCH}>
						Back
					</Button>
					<Button
						className={TOUCH}
						onClick={() => setNothing(picked.length === 0)}
					>
						Sign in with Google
					</Button>
				</>
			}
		>
			{choice && (
				<div className="mb-4 divide-y divide-border">
					{SERVICES.map(({ id, says }) => (
						<Field key={id} orientation="horizontal" className="py-2.5">
							<Checkbox
								id={id}
								checked={picked.includes(id)}
								onCheckedChange={(checked) => {
									setNothing(false);
									setPicked((now) =>
										checked ? [...now, id] : now.filter((one) => one !== id),
									);
								}}
							/>
							<FieldContent>
								<FieldLabel htmlFor={id}>{id}</FieldLabel>
								<FieldDescription>{says}</FieldDescription>
							</FieldContent>
						</Field>
					))}
				</div>
			)}
			{nothing ? (
				<FailureAlert title="Tick Mail, Calendar or both." />
			) : (
				<p className="text-sm text-muted-foreground">
					{tickEveryBox(picked.length > 0 ? picked : offered)}
				</p>
			)}
		</Step>
	);
}

export function Added({ services }: { services: Service[] }) {
	const [first, ...others] = [...services].reverse();
	const open = (service: Service) =>
		service === "Mail" ? "Open mail" : "Open calendar";
	return (
		<Step
			at={2}
			title="Your Google account is added"
			says="You don't have to wait here."
			actions={
				<>
					{first && <Button className={TOUCH}>{open(first)}</Button>}
					{others.map((service) => (
						<Button key={service} variant="secondary" className={TOUCH}>
							{open(service)}
						</Button>
					))}
				</>
			}
		>
			<p className="mb-2 text-sm font-medium wrap-anywhere">{ALICE}</p>
			{services.includes("Mail") && (
				<CheckRow
					label="Mail"
					detail="Coming in now, the newest first."
					state="running"
				/>
			)}
			<CheckRow
				label="Calendar"
				detail="Your calendars and their events are coming in now."
				state="running"
			/>
		</Step>
	);
}

/** Google lets a person leave a box open. What did get a tick comes in. */
export function BoxLeftOpen({ mailCameIn }: { mailCameIn: boolean }) {
	return (
		<Step
			at={2}
			title="Google didn't share your calendar"
			says="A box on Google's page had no tick."
			actions={
				<>
					<Button className={TOUCH}>Sign in again</Button>
					<Button variant="secondary" className={TOUCH}>
						{mailCameIn ? "Go on without it" : "Stop"}
					</Button>
				</>
			}
		>
			{mailCameIn && (
				<CheckRow
					label="Mail"
					detail="Coming in now, the newest first."
					state="running"
				/>
			)}
			<CheckRow
				label="Calendar"
				detail="Sign in again and tick every box on Google's page."
				state="failed"
			/>
		</Step>
	);
}

/** The person signed in for one account and picked another at Google. */
export function OtherAccount() {
	return (
		<Step
			at={2}
			title="That's another Google account"
			says="Nothing changed in Remit."
			actions={
				<>
					<Button className={TOUCH}>Sign in again</Button>
					<Button variant="secondary" className={TOUCH}>
						Stop
					</Button>
				</>
			}
		>
			<dl className="grid gap-3 text-sm">
				<div>
					<dt className="text-muted-foreground">You chose at Google</dt>
					<dd className="font-medium wrap-anywhere">{ALICE_WORK}</dd>
				</div>
				<div>
					<dt className="text-muted-foreground">Remit needs</dt>
					<dd className="font-medium wrap-anywhere">{ALICE}</dd>
				</div>
			</dl>
		</Step>
	);
}

export const SORTER_QUESTION = {
	title: `May ${SORTER.name} help sort your mail?`,
	says: `${SORTER.name} is another company, at ${SORTER.address}.`,
	yes: "Yes, send it",
	no: "No, keep it in Remit",
};

export const WhatSorterGets = () => (
	<>
		<div>
			<p>It gets this from each new mail:</p>
			<ul className="mt-1 list-outside list-disc pl-5 text-muted-foreground">
				<li>who sent it, and who it is for</li>
				<li>the subject and the date</li>
				<li>the first 1,500 words</li>
				<li>if it comes from a mailing list</li>
				<li>if the sender is who they say they are</li>
			</ul>
		</div>
		<p>If you say no, Remit sorts your mail by itself.</p>
	</>
);

/** Asked once, and only where an outside service sorts the mail. */
export function AskSorter() {
	return (
		<Step
			at={2}
			steps={["Account", "Google", "Sorting", "Done"]}
			title={SORTER_QUESTION.title}
			says={SORTER_QUESTION.says}
			actions={
				<>
					<Button variant="secondary" className={TOUCH}>
						{SORTER_QUESTION.yes}
					</Button>
					<Button variant="secondary" className={TOUCH}>
						{SORTER_QUESTION.no}
					</Button>
				</>
			}
		>
			<div className="grid gap-4 text-sm">
				<WhatSorterGets />
				<p className="text-muted-foreground">
					You can change your answer in Settings › Accounts.
				</p>
			</div>
		</Step>
	);
}
