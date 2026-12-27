import type { RemitImapClassificationSettings } from "@remit/api-http-client/types.gen.ts";
import {
	Alert,
	AlertDescription,
	AlertTitle,
	Button,
	ButtonLink,
	FailureAlert,
} from "@remit/ui";
import { ExternalLink, TriangleAlert } from "@remit/ui/icons";
import { useEffect, useId, useRef } from "react";
import { classificationReportHref } from "../../../lib/classification";
import {
	isConnectedToOpenRouter,
	OPEN_ROUTER_CREDITS,
	OPEN_ROUTER_KEYS,
} from "../../../lib/open-router";
import { ClassificationFailureAlert } from "./ClassificationFailureAlert";
import { TestOutcome } from "./TestOutcome";
import type { OpenRouter, OpenRouterNotice } from "./useOpenRouter";

const SIGN_IN_FAILURES = {
	Refused: {
		title: "OpenRouter didn't accept this sign-in",
		error: "Connect again.",
		canReport: true,
	},
	Unreachable: {
		title: "OpenRouter didn't answer",
		error: "Nothing changed. Connect again in a moment.",
		canReport: true,
	},
	NotOpened: {
		title: "Couldn't open OpenRouter's sign-in page",
		error:
			"Check your connection, and anything blocking redirects, then try again.",
		canReport: true,
	},
	OtherWindow: {
		title: "This sign-in started in another window",
		error: "Connect again here.",
		canReport: false,
	},
	KeyRejected: {
		title: "OpenRouter no longer accepts Remit's key",
		error: "It was deleted or it expired. Connect again.",
		canReport: false,
	},
};

const BUSY_LABEL = {
	Opening: "Opening OpenRouter…",
	Connecting: "Connecting…",
};

function NoCredit() {
	return (
		<Alert role="status" className="*:[svg]:text-warning">
			<TriangleAlert aria-hidden="true" />
			<AlertTitle>
				Connected, but your OpenRouter account has no credit
			</AlertTitle>
			<AlertDescription>
				<div>Built-in rules label your mail until you add some.</div>
				<ButtonLink
					size="sm"
					variant="secondary"
					className="mt-2 min-h-11 no-underline! desktop:min-h-7"
					href={OPEN_ROUTER_CREDITS}
					target="_blank"
					rel="noopener noreferrer"
				>
					Add credit
					<ExternalLink aria-hidden="true" />
				</ButtonLink>
			</AlertDescription>
		</Alert>
	);
}

function Notice({ notice }: { notice: OpenRouterNotice }) {
	if (notice.kind === "NoCredit") return <NoCredit />;
	if (notice.kind === "Test")
		return <TestOutcome result={notice.result} presetLabel="OpenRouter" />;
	if (notice.kind === "Failure")
		return <ClassificationFailureAlert failure={notice.failure} />;
	const { title, error, canReport } = SIGN_IN_FAILURES[notice.kind];
	return (
		<FailureAlert
			title={title}
			error={error}
			reportHref={
				canReport ? classificationReportHref(title, error) : undefined
			}
		/>
	);
}

export function OpenRouterForm({
	openRouter,
	settings,
	hintId,
}: {
	openRouter: OpenRouter;
	settings: RemitImapClassificationSettings;
	/** What the provider list says about OpenRouter. */
	hintId: string;
}) {
	const { step, notice, focus, focused } = openRouter;
	const connectRef = useRef<HTMLButtonElement>(null);
	const accountRef = useRef<HTMLParagraphElement>(null);
	const noticeId = useId();
	const connected = isConnectedToOpenRouter(settings);
	const refused = notice?.kind === "KeyRejected";
	const busy = step === "Opening" || step === "Connecting";

	useEffect(() => {
		// "Account" and "FirstConnect" are asked for before the settings that draw
		// them are in. Until then the button on screen is one that goes away.
		if (focus === "FirstConnect" && settings.state !== "NotConfigured") return;
		const target = focus === "Account" ? accountRef : connectRef;
		if (!focus || !target.current) return;
		target.current.focus({ preventScroll: focus === "Account" });
		focused();
	}, [focus, focused, settings.state]);

	const connect = (
		<Button
			ref={connectRef}
			variant={connected && !refused ? "secondary" : "default"}
			className="min-h-11"
			aria-disabled={busy}
			aria-busy={busy}
			aria-describedby={notice ? noticeId : connected ? undefined : hintId}
			onClick={openRouter.signIn}
		>
			{step === "Opening" || step === "Connecting"
				? BUSY_LABEL[step]
				: connected
					? "Connect again"
					: "Connect OpenRouter"}
		</Button>
	);

	return (
		<>
			{connected ? (
				<div className="grid gap-1">
					<p className="text-xs font-medium text-muted-foreground">Account</p>
					<div className="flex flex-wrap items-center gap-2">
						<p
							ref={accountRef}
							tabIndex={-1}
							className={`flex-1 text-dense outline-none ${refused ? "text-destructive" : "text-foreground"}`}
						>
							<span className="sr-only">OpenRouter </span>
							{refused ? "key refused" : "connected"}
						</p>
						<Button
							variant="secondary"
							className="min-h-11"
							aria-disabled={step !== "Idle"}
							aria-busy={step === "Testing"}
							onClick={() => openRouter.test(settings.model)}
						>
							{step === "Testing" ? "Testing…" : "Test connection"}
						</Button>
						{connect}
					</div>
					<ButtonLink
						variant="link"
						className="min-h-11 justify-self-start px-0"
						href={OPEN_ROUTER_KEYS}
						target="_blank"
						rel="noopener noreferrer"
					>
						Your keys at OpenRouter
						<ExternalLink aria-hidden="true" />
					</ButtonLink>
				</div>
			) : (
				connect
			)}
			{notice && (
				<div id={noticeId}>
					<Notice notice={notice} />
				</div>
			)}
		</>
	);
}
