import {
	ACCOUNT_SERVICE_EMPTY_MESSAGE,
	AccountServiceChoice,
	Button,
	cn,
	FailureAlert,
} from "@remit/ui";
import { LoaderCircle } from "@remit/ui/icons";
import { useState } from "react";
import {
	addedServicesOf,
	mailSignInOf,
	type SignInTask,
	signInOf,
} from "../../lib/sign-in";
import { type Flow, FlowStep, useStepKeys } from "../onboarding/FlowStep";
import { lookOf, pagesOf, servicesText } from "./provider-looks";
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
	const { error, redirecting, start } = useProviderSignIn({
		provider,
		initialError: wrong,
		isDone: (candidate, before) => {
			const signIn = signInOf(candidate);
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
				// The mail server can refuse an account whose sign-in still works.
				!(
					mailSignInOf(candidate) &&
					candidate.connectionState === "reauth_required"
				) &&
				services.every((service) => signIn.grantedServices.includes(service))
			);
		},
		onConnected,
	});
	const choose = !account && provider.services.length > 1;
	const { button, notes } = lookOf(provider.key);

	const submit = () => {
		setNothingTicked(services.length === 0);
		if (services.length === 0) return;
		start({ email, services, accountId: account?.accountId });
	};

	useStepKeys({ onEnter: submit, onEscape: onBack ?? flow.onExit });

	return (
		<FlowStep
			flow={flow}
			title={`Sign in with ${provider.name}`}
			subtitle={
				choose
					? "Choose what you want to use in Remit."
					: services.includes("Mail")
						? `Use your ${provider.name} ${servicesText(services)} in Remit.`
						: (notes?.Calendar ??
							`See and change your ${provider.name} events in Remit.`)
			}
			actions={
				<>
					{onBack && (
						<Button variant="secondary" onClick={onBack}>
							Back
						</Button>
					)}
					<Button
						variant={button ? "outline" : "default"}
						className={cn(button?.className)}
						disabled={redirecting}
						onClick={submit}
					>
						{redirecting ? (
							<LoaderCircle className="animate-spin" />
						) : (
							button && <img src={button.logo} alt="" className="size-5" />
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
						notes={notes}
						onChange={(next) => {
							setServices(next);
							setNothingTicked(false);
						}}
						error={nothingTicked ? ACCOUNT_SERVICE_EMPTY_MESSAGE : undefined}
					/>
				)}
				{services.length > 0 && (
					<div className="text-sm text-foreground">
						<p>At {provider.name}:</p>
						<ol className="mt-1 list-outside list-decimal space-y-1 pl-5">
							{pagesOf(provider, services, email).map((page) => (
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
