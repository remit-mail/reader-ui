import {
	Button,
	Checkbox,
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
import { SERVICES, type Service, SORTER, TOUCH } from "./family";
import { AtGoogle, GoogleButton } from "./ToGoogle";

const STEPS = ["Account", "Google"];

function Step({
	at,
	steps = STEPS,
	wizard = "Add an account",
	onExit = () => undefined,
	title,
	says,
	actions,
	children,
}: {
	at: number;
	steps?: string[];
	wizard?: string;
	onExit?: () => void;
	title: string;
	says: string;
	actions: ReactNode;
	children?: ReactNode;
}) {
	return (
		<div className="flex h-dvh flex-col font-sans text-foreground">
			<Wizard
				title={wizard}
				activeStep={at}
				onStepChange={() => undefined}
				onExit={onExit}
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

/** Without a Mail offer, Gmail still goes in as another mail account. */
export function PickAccount({ offered }: { offered: Service[] }) {
	const mail = offered.includes("Mail");
	const [picked, setPicked] = useState(mail ? "Google" : "Google Calendar");
	const kinds = [
		{
			name: mail ? "Google" : "Google Calendar",
			description: mail
				? "Gmail and Google Calendar. You sign in with Google."
				: "You sign in with Google.",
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
			actions={<Button className={TOUCH}>Continue</Button>}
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
 * The step before Google, and the place where a person lands when it didn't
 * work. "Sign in again" opens it too. The rows are the app's
 * `AccountServiceChoice` with plainer words. The words go into
 * `ACCOUNT_SERVICE_ROWS`, so Microsoft's step reads the same.
 */
export function BeforeGoogle({
	offered = ["Calendar"],
	account,
	task,
	choose = offered.length > 1 && !task,
	wrong,
	refused = false,
	onExit,
	onGoogle,
}: {
	offered?: Service[];
	/** The address to choose, when Remit knows it. */
	account?: string;
	/** What the person does with an account that Remit has already. */
	task?: "Sign in again" | "Add Google Calendar";
	/** The person picks the services. */
	choose?: boolean;
	/** What went wrong at Google. */
	wrong?: string;
	/** The button was pressed with nothing ticked. */
	refused?: boolean;
	onExit?: () => void;
	/** With the services that the person asked for. */
	onGoogle?: (services: Service[]) => void;
}) {
	const [picked, setPicked] = useState(refused ? [] : offered);
	const [nothing, setNothing] = useState(refused);
	return (
		<Step
			at={task ? 0 : 1}
			steps={task ? ["Google"] : STEPS}
			wizard={task}
			onExit={onExit}
			title="Sign in with Google"
			says={
				choose
					? "Choose what you want to use in Remit."
					: "See and change your Google events in Remit."
			}
			actions={
				<>
					{!task && (
						<Button variant="secondary" className={TOUCH}>
							Back
						</Button>
					)}
					<GoogleButton
						onClick={() => {
							setNothing(picked.length === 0);
							if (picked.length > 0) onGoogle?.(picked);
						}}
					/>
				</>
			}
		>
			{wrong && <FailureAlert className="mb-4" title={wrong} />}
			{choose && (
				<div className="mb-4 divide-y divide-border">
					{SERVICES.map(({ id, says }) => (
						<Field key={id} orientation="horizontal" className="py-2.5">
							<Checkbox
								id={id}
								checked={picked.includes(id)}
								onCheckedChange={(checked) => {
									setNothing(false);
									setPicked((now) =>
										SERVICES.map((service) => service.id).filter((one) =>
											one === id ? checked : now.includes(one),
										),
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
				<AtGoogle
					account={account}
					services={picked.length > 0 ? picked : offered}
				/>
			)}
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
			steps={[...STEPS, "Sorting"]}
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
