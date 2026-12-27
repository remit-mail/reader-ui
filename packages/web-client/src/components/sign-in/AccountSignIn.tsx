import { WizardOverlay } from "@remit/ui";
import { addedServicesOf, type SignInTask } from "../../lib/sign-in";
import { ProviderSignInStep } from "./ProviderSignInStep";

/** Signs an account in again, or adds a service to it, over the settings. */
export function AccountSignIn({
	task,
	onClose,
	onConnected,
}: {
	task: SignInTask;
	onClose: () => void;
	onConnected: (accountId: string) => void;
}) {
	// After an import the services are on, and the provider hasn't given them yet.
	const added = addedServicesOf(task).filter(
		(service) => !task.account?.syncedServices.includes(service),
	);
	const title =
		added.length > 0
			? `Add ${task.provider.name} ${added.join(" and ")}`
			: "Sign in again";
	return (
		<WizardOverlay label={title}>
			<ProviderSignInStep
				flow={{
					title,
					steps: [{ title: task.provider.name, description: "" }],
					activeStep: 0,
					onStepChange: () => undefined,
					onExit: onClose,
				}}
				task={task}
				onConnected={onConnected}
			/>
		</WizardOverlay>
	);
}
