import {
	ACCOUNT_SERVICE_EMPTY_MESSAGE,
	AccountServiceChoice,
	Button,
	FailureAlert,
	MailAgeField,
	mailAgeError,
	mailAgeOf,
	sameMailAge,
	syncFromOf,
} from "@remit/ui";
import { LoaderCircle } from "@remit/ui/icons";
import { useState } from "react";
import {
	addedServicesOf,
	hasMail,
	type SignInTask,
	servicesText,
} from "../../lib/sign-in";
import { type Flow, FlowStep, useStepKeys } from "../onboarding/FlowStep";
import { useProviderSignIn } from "./useProviderSignIn";

export interface ProviderSignInStepProps {
	flow: Flow;
	task: SignInTask;
	onBack?: () => void;
	onConnected: (accountId: string) => void;
}

/**
 * The step before a provider's page, and the place where a person lands when it
 * didn't work. Every way to such a page passes it, so a person knows what they
 * meet there. Only a new account chooses its services here.
 */
export function ProviderSignInStep({
	flow,
	task,
	onBack,
	onConnected,
}: ProviderSignInStepProps) {
	const { provider, account, wrong } = task;
	const email = account?.email ?? task.email;
	const [services, setServices] = useState(task.services);
	const [nothingTicked, setNothingTicked] = useState(false);
	const savedMailAge = mailAgeOf(account?.syncFrom ?? "");
	const [mailAge, setMailAge] = useState(savedMailAge);
	const [mailAgeWrong, setMailAgeWrong] = useState<string>();
	const { error, redirecting, start } = useProviderSignIn({
		provider,
		initialError: wrong,
		isDone: (candidate, before) => {
			const { signIn } = candidate;
			// A person who adds an account can sign in to one that is here with an
			// app password.
			if (!account)
				return (
					addedServicesOf({
						account: before,
						services: signIn?.grantedServices ?? [],
					}).length > 0
				);
			return (
				candidate.accountId === account.accountId &&
				signIn?.state === "Active" &&
				services.every((service) => signIn.grantedServices.includes(service))
			);
		},
		onConnected,
	});
	const choose = !account && provider.services.length > 1;
	const bringsNewMail =
		services.includes("Mail") && !(account && hasMail(account));
	// An older server doesn't say it, and "all mail" would be a guess.
	const asksMailAge =
		bringsNewMail && (!account || account.syncFrom !== undefined);
	const mailAgeField = asksMailAge && (
		<MailAgeField
			isNew
			value={mailAge}
			error={mailAgeWrong}
			onChange={(next) => {
				setMailAgeWrong(undefined);
				setMailAge(next);
			}}
		/>
	);
	const pages = [
		email ? `Choose ${email}.` : "Choose your account.",
		...provider.look.pages,
	];

	const submit = () => {
		setNothingTicked(services.length === 0);
		if (services.length === 0) return;
		// What the account already has goes on without being sent again.
		const newMailAge = bringsNewMail && !sameMailAge(mailAge, savedMailAge);
		const ageWrong = newMailAge ? mailAgeError(mailAge) : undefined;
		setMailAgeWrong(ageWrong);
		if (ageWrong) return;
		start({
			email,
			services,
			accountId: account?.accountId,
			syncFrom: newMailAge ? syncFromOf(mailAge) : undefined,
		});
	};

	useStepKeys({ onEnter: submit, onEscape: onBack ?? flow.onExit });

	return (
		<FlowStep
			flow={flow}
			title={`Sign in with ${provider.name}`}
			subtitle={
				choose
					? "What do you want to use in Remit: mail, calendar or both?"
					: services.includes("Mail")
						? `Use your ${provider.name} ${servicesText(services)} in Remit.`
						: `See and change your ${provider.name} events in Remit.`
			}
			actions={
				<>
					{onBack && (
						<Button variant="secondary" onClick={onBack}>
							Back
						</Button>
					)}
					<Button
						variant="outline"
						// Google's rules hold for every provider:
						// https://developers.google.com/identity/branding-guidelines
						className="border-[#747775] bg-white text-[#1f1f1f] hover:bg-[#f2f2f2] hover:text-[#1f1f1f] dark:border-[#8e918f] dark:bg-[#131314] dark:text-[#e3e3e3] dark:hover:bg-[#2a2a2c] dark:hover:text-[#e3e3e3]"
						disabled={redirecting}
						onClick={submit}
					>
						{redirecting ? (
							<LoaderCircle className="animate-spin" />
						) : (
							<img
								src={`data:image/svg+xml,${encodeURIComponent(provider.look.logo)}`}
								alt=""
								className="size-5"
							/>
						)}
						Sign in with {provider.name}
					</Button>
				</>
			}
		>
			<div className="space-y-4">
				{error && <FailureAlert title={error} />}
				{choose && (
					<AccountServiceChoice
						offered={provider.services}
						selected={services}
						onChange={(next) => {
							setServices(next);
							setNothingTicked(false);
						}}
						error={nothingTicked ? ACCOUNT_SERVICE_EMPTY_MESSAGE : undefined}
						mailSettings={mailAgeField}
					/>
				)}
				{!choose && mailAgeField}
				{services.length > 0 && (
					<div className="text-sm text-foreground">
						<p>At {provider.name}:</p>
						<ol className="mt-1 list-outside list-decimal space-y-1 pl-5">
							{pages.map((page) => (
								<li key={page} className="wrap-anywhere">
									{page}
								</li>
							))}
						</ol>
					</div>
				)}
			</div>
		</FlowStep>
	);
}
