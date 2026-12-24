import { Button, WizardOverlay } from "@remit/ui";
import { Plus } from "@remit/ui/icons";
import { useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { AccountMenu } from "../../auth/AccountMenu";
import { useIsDesktop } from "../../hooks/useMediaQuery";
import { configOptions } from "../../lib/config-options";
import { useOpenSignedIn } from "../../routing";
import { AppFrame } from "../layout/AppFrame";
import { OnboardingWizard } from "../onboarding/OnboardingWizard";
import { MailNavSettings } from "./MailNav";

const TITLE = "There is no mail here yet.";
const ADD = "Add a mail account";

/**
 * The whole of "Mail" for a person whose accounts have no mail. Without a
 * sidebar it holds Settings and the account menu, because the drawer that has
 * them lists folders.
 */
export function NoMailPage() {
	const isDesktop = useIsDesktop();
	const queryClient = useQueryClient();
	const openSignedIn = useOpenSignedIn();
	const [isAdding, setIsAdding] = useState(false);
	return (
		<AppFrame
			places={null}
			topBar={
				<div className="ml-auto">
					<AccountMenu />
				</div>
			}
		>
			<main className="safe-area-frame h-full overflow-y-auto bg-background px-4 desktop:rounded-tl-xl desktop:px-8 desktop:py-6">
				{!isDesktop && (
					<div className="-mr-2 flex h-14 items-center justify-end">
						<MailNavSettings />
						<AccountMenu />
					</div>
				)}
				<h1 className="text-lg font-title">{TITLE}</h1>
				<Button
					className="mt-4 h-11 desktop:h-8"
					onClick={() => setIsAdding(true)}
				>
					<Plus />
					{ADD}
				</Button>
			</main>
			{isAdding && (
				<WizardOverlay label={ADD}>
					<OnboardingWizard
						skipWelcome
						startsWithMail
						onSignedIn={openSignedIn}
						onComplete={() =>
							void queryClient.invalidateQueries({
								queryKey: configOptions().queryKey,
							})
						}
						onCancel={() => setIsAdding(false)}
					/>
				</WizardOverlay>
			)}
		</AppFrame>
	);
}
