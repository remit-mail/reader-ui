import type {
	RemitImapAccountResponse,
	RemitImapClassificationConfigured,
	RemitImapClassificationPreset,
	RemitImapClassificationUsage,
} from "@remit/api-http-client/types.gen.ts";
import { ConfirmPrompt, Switch } from "@remit/ui";
import { useState } from "react";
import { useAnswerAboutService } from "../../../hooks/useClassificationSettings";
import { isCapped, serviceOf, usageCost } from "../../../lib/classification";
import { ClassificationFailureAlert } from "./ClassificationFailureAlert";

/** One mail account: its name, and what went to the service today. */
export function AccountUsage({
	name,
	account,
	usage,
	settings,
	preset,
}: {
	name: string;
	account: RemitImapAccountResponse | undefined;
	usage: RemitImapClassificationUsage;
	settings: RemitImapClassificationConfigured;
	preset: RemitImapClassificationPreset | undefined;
}) {
	const calls = (
		<>
			<span className="text-foreground">
				{usage.calls} / {usage.dailyLimit} calls
			</span>{" "}
			<span className="text-xs">
				{usageCost(usage, preset)}
				{isCapped(usage) && (
					<span className="text-warning"> · limit reached</span>
				)}
			</span>
		</>
	);
	const signIn = account?.signIn;
	if (!account || !signIn || signIn.outsideClassification === "NotNeeded")
		return (
			<div className="flex flex-wrap items-baseline justify-between gap-x-3">
				<dt className="min-w-0 truncate text-dense text-foreground">{name}</dt>
				<dd className="text-right text-dense text-muted-foreground">{calls}</dd>
			</div>
		);
	const { service, isCompany } = serviceOf(settings, preset);
	const isAllowed = signIn.outsideClassification === "Allowed";
	return (
		<div className="grid min-h-11 grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3">
			<dt className="truncate text-dense text-foreground">{name}</dt>
			{isAllowed ? (
				<dd className="text-dense text-muted-foreground">{calls}</dd>
			) : (
				<dd className="text-xs text-muted-foreground">
					Not sent to {service}. {signIn.name} mail needs your yes first.
				</dd>
			)}
			<ServiceAnswer
				name={name}
				account={account}
				service={service}
				isCompany={isCompany}
				baseUrl={settings.baseUrl}
				isAllowed={isAllowed}
			/>
		</div>
	);
}

/** Whether the mail of an account may go to the service. Only a yes is asked. */
function ServiceAnswer({
	name,
	account,
	service,
	isCompany,
	baseUrl,
	isAllowed,
}: {
	name: string;
	account: RemitImapAccountResponse;
	service: string;
	isCompany: boolean;
	baseUrl: string;
	isAllowed: boolean;
}) {
	const [isAsking, setIsAsking] = useState(false);
	const save = useAnswerAboutService();
	const host = new URL(baseUrl).host;
	const answer = (outsideClassification: "Allowed" | "Refused") =>
		save.mutate({
			path: { accountId: account.accountId },
			body: { outsideClassification, outsideClassificationBaseUrl: baseUrl },
		});
	return (
		<>
			<dd className="col-start-2 row-span-2 row-start-1 flex">
				<Switch
					checked={isAllowed}
					aria-label={`Send mail of ${name} to ${service}`}
					readOnly={save.isPending}
					aria-disabled={save.isPending}
					aria-busy={save.isPending}
					className="aria-disabled:opacity-50"
					onCheckedChange={() =>
						isAllowed ? answer("Refused") : setIsAsking(true)
					}
				/>
				<ConfirmPrompt
					isOpen={isAsking}
					title={`May ${isCompany ? service : "this service"} help sort your mail?`}
					description={
						isCompany
							? `${service} is another company, at ${host}.`
							: `It runs at ${host}.`
					}
					confirmLabel="Yes, send it"
					cancelLabel="No, keep it in Remit"
					onConfirm={() => {
						setIsAsking(false);
						answer("Allowed");
					}}
					onCancel={() => setIsAsking(false)}
				>
					<p className="text-sm font-medium wrap-anywhere">{account.email}</p>
					<div className="text-sm">
						<p>It gets this from each new mail:</p>
						<ul className="mt-1 list-outside list-disc space-y-1 pl-5 text-muted-foreground">
							<li>who sent it, and who it is for</li>
							<li>the subject and the date</li>
							<li>the first 1,500 words</li>
							<li>if it comes from a mailing list</li>
							<li>if the sender is who they say they are</li>
						</ul>
					</div>
					<p className="text-sm">
						If you say no, Remit sorts your mail by itself.
					</p>
				</ConfirmPrompt>
			</dd>
			{save.error && (
				<dd className="col-span-2 mt-2">
					<ClassificationFailureAlert
						failure={{
							title: "Your answer was not saved",
							error: save.error,
						}}
					/>
				</dd>
			)}
		</>
	);
}
