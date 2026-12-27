import {
	Alert,
	AlertDescription,
	AlertTitle,
	Button,
	ButtonLink,
	FailureAlert,
	Field,
	FieldLabel,
	Input,
	SidePanel,
} from "@remit/ui";
import {
	CircleCheck,
	Download,
	LoaderCircle,
	TriangleAlert,
} from "@remit/ui/icons";
import { AppStory } from "@/mocks/story-frame/AppStory";

const nothing = () => undefined;

const EMAIL = "alice.tan@gmail.example";

const ERASED = [
	"All connected accounts disconnected and access tokens revoked.",
	"Synced mail cache and search index.",
	"AI history and insights.",
	"Preferences and rules.",
];

export type Copy =
	| { state: "making" }
	| { state: "ready"; downloadBefore: string; missingMails?: number }
	| { state: "failed"; errorMessage: string };

function CopyReady({
	downloadBefore,
	missingMails = 0,
}: Extract<Copy, { state: "ready" }>) {
	const missing = missingMails > 0;
	const one = missingMails === 1;
	return (
		<Alert
			role="status"
			className={missing ? "*:[svg]:text-warning" : "*:[svg]:text-success"}
		>
			{missing ? (
				<TriangleAlert aria-hidden="true" />
			) : (
				<CircleCheck aria-hidden="true" />
			)}
			<AlertTitle>
				{missing
					? `Your copy is ready, but ${missingMails} ${one ? "mail is" : "mails are"} missing`
					: "Your copy is ready"}
			</AlertTitle>
			<AlertDescription>
				{missing && (
					<p>The ZIP lists {one ? "it" : "them"} in about-this-copy.txt.</p>
				)}
				<p>
					Download the copy before {downloadBefore}. Keep this panel open until
					you have it: the link is only here.
				</p>
				<p>
					Deleting your Remit account erases the copy too, so let the download
					finish first.
				</p>
			</AlertDescription>
			<ButtonLink
				href="#copy"
				className="col-start-2 mt-2 min-h-11 justify-self-start desktop:min-h-8"
			>
				<Download />
				Download ZIP
			</ButtonLink>
		</Alert>
	);
}

/** What takes the place of "Export my data first" once somebody pressed it. */
function CopyState({ copy }: { copy: Copy }) {
	if (copy.state === "ready") return <CopyReady {...copy} />;
	if (copy.state === "failed")
		return (
			<FailureAlert
				title="Couldn't make the copy"
				error={copy.errorMessage}
				onRetry={nothing}
				retryLabel="Try again"
			/>
		);
	return (
		<Alert role="status">
			<LoaderCircle className="animate-spin" aria-hidden="true" />
			<AlertTitle>Making a copy of your mail</AlertTitle>
			<AlertDescription>
				<p>
					This can take long with a lot of mail. Keep this panel open: the
					download link appears here.
				</p>
				<p>
					Deleting your Remit account erases the copy too, so download it first.
				</p>
			</AlertDescription>
		</Alert>
	);
}

/**
 * The app's `DeleteAccountDialog` over its settings, drawn again because the
 * shipped one can't show these states. The build changes that panel, and only
 * where `CopyState` stands here.
 */
export function CopyOfAllMail({ copy }: { copy: Copy }) {
	return (
		<>
			<AppStory url="/settings/accounts" />
			<SidePanel open onClose={nothing} title="Delete your Remit account">
				<div className="space-y-4 text-dense text-muted-foreground">
					<p>This permanently erases everything Remit holds for you:</p>
					<ul className="space-y-1.5 text-xs">
						{ERASED.map((what) => (
							<li key={what} className="flex gap-2">
								<span className="text-destructive">•</span>
								{what}
							</li>
						))}
					</ul>
					<div className="rounded-md border border-border bg-muted px-3 py-2 text-xs">
						<strong className="text-foreground">
							Your mail at Gmail / IMAP is not deleted.
						</strong>{" "}
						This only removes Remit's copy and its access — the mail stays in
						your provider mailboxes.
					</div>
					<CopyState copy={copy} />
					<Field>
						<FieldLabel
							htmlFor="confirm-remit-email"
							className="block text-foreground"
						>
							Type{" "}
							<span className="font-mono text-muted-foreground">{EMAIL}</span>{" "}
							to confirm
						</FieldLabel>
						<Input
							id="confirm-remit-email"
							type="email"
							placeholder={EMAIL}
							autoComplete="off"
						/>
					</Field>
				</div>
				<div className="flex flex-wrap gap-2">
					<Button variant="secondary">Cancel</Button>
					<Button variant="destructive">Delete everything</Button>
				</div>
			</SidePanel>
		</>
	);
}
