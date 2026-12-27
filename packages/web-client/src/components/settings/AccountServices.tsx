import {
	accountDetailOperationsUpdateAccountMutation,
	accountSignInOperationsDisconnectSignInMutation,
	calendarOperationsListCalendarsQueryKey,
	configOperationsGetConfigQueryKey,
} from "@remit/api-http-client/@tanstack/react-query.gen.ts";
import type {
	RemitImapAccountResponse,
	RemitImapAccountSignIn,
} from "@remit/api-http-client/types.gen.ts";
import {
	type AccountService,
	type AccountServiceIntent,
	AccountServiceToggles,
	Button,
	ConfirmAction,
	FailureAlert,
	formatErrorMessage,
} from "@remit/ui";
import { CalendarDays, CalendarOff } from "@remit/ui/icons";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { rereadEvents } from "../../hooks/calendar/useCalendars";
import {
	buildBugReportContext,
	buildGitHubIssueUrl,
} from "../../lib/bug-report";
import { invalidateSidebar } from "../../lib/sidebar";
import {
	SERVICES,
	sharedServicesOf,
	signedInServicesOf,
} from "../../lib/sign-in";

interface AccountServiceRefusal {
	service: AccountService;
	intent: AccountServiceIntent;
	message: string;
}

const refusalTitle = (refusal: AccountServiceRefusal): string =>
	`Couldn't turn ${refusal.service.toLowerCase()} ${refusal.intent}`;

const reportHref = (refusal: AccountServiceRefusal): string =>
	buildGitHubIssueUrl(
		buildBugReportContext({
			title: `Bug: ${refusalTitle(refusal)}`,
			errorMessage: `${refusalTitle(refusal)} — ${refusal.message}`,
		}),
	);

const withService = (
	services: AccountService[],
	service: AccountService,
): AccountService[] =>
	SERVICES.filter(
		(candidate) => candidate === service || services.includes(candidate),
	);

export const ChooseCalendars = ({ onClick }: { onClick: () => void }) => (
	<Button variant="secondary" className="h-11 desktop:h-8" onClick={onClick}>
		<CalendarDays />
		Choose calendars
	</Button>
);

/** The server drops these with the sign-in, for good. */
const lostText = ({ openChanges, name }: RemitImapAccountSignIn): string => {
	if (openChanges === 0) return "";
	return openChanges === 1
		? ` 1 calendar change that ${name} doesn't have yet is lost.`
		: ` ${openChanges} calendar changes that ${name} doesn't have yet are lost.`;
};

/** Lets Remit forget a sign-in. Its account goes on with an app password. */
function RemoveSignIn({
	accountId,
	signIn,
}: {
	accountId: string;
	signIn: RemitImapAccountSignIn;
}) {
	const queryClient = useQueryClient();
	const disconnect = useMutation({
		...accountSignInOperationsDisconnectSignInMutation(),
		onSuccess: () =>
			Promise.all(
				[
					configOperationsGetConfigQueryKey(),
					calendarOperationsListCalendarsQueryKey(),
				].map((queryKey) => queryClient.invalidateQueries({ queryKey })),
			),
	});
	return (
		<ConfirmAction
			label={`Remove the sign-in with ${signIn.name}`}
			icon={<CalendarOff />}
			description={`Your ${signIn.name} calendars go from Remit. Your mail stays, and nothing changes at ${signIn.name}.${lostText(signIn)}`}
			confirmLabel="Remove the sign-in"
			destructive
			pending={disconnect.isPending}
			error={
				disconnect.error ? formatErrorMessage(disconnect.error) : undefined
			}
			onConfirm={() => disconnect.mutate({ path: { accountId } })}
		/>
	);
}

export interface AccountServicesProps {
	account: RemitImapAccountResponse;
	providerName: string;
	offered: AccountService[];
	/** Asks for a service that the provider doesn't share yet. */
	onAddService: (service: AccountService) => void;
	onChooseCalendars?: () => void;
	onRemoveAccount: () => void;
}

export function AccountServices({
	account,
	providerName,
	offered,
	onAddService,
	onChooseCalendars,
	onRemoveAccount,
}: AccountServicesProps) {
	const queryClient = useQueryClient();
	const shared = sharedServicesOf(account);
	const [refusal, setRefusal] = useState<AccountServiceRefusal | null>(null);

	const save = useMutation({
		...accountDetailOperationsUpdateAccountMutation(),
		onSuccess: () => {
			void invalidateSidebar(queryClient);
			// The server leaves out the events of a calendar that is off.
			void rereadEvents(queryClient, []);
			return queryClient.invalidateQueries({
				queryKey: configOperationsGetConfigQueryKey(),
			});
		},
	});

	const enabled =
		save.isPending && save.variables?.body.syncedServices
			? save.variables.body.syncedServices
			: account.syncedServices;
	const commit = (
		services: AccountService[],
		service: AccountService,
		intent: AccountServiceIntent,
	) => {
		setRefusal(null);
		save.mutate(
			{
				path: { accountId: account.accountId },
				body: { syncedServices: services },
			},
			{
				onError: (error) =>
					setRefusal({ service, intent, message: formatErrorMessage(error) }),
			},
		);
	};

	const requestChange = (
		service: AccountService,
		intent: AccountServiceIntent,
	) => {
		if (intent === "off") {
			if (enabled.length === 1) onRemoveAccount();
			else
				commit(
					enabled.filter((candidate) => candidate !== service),
					service,
					"off",
				);
			return;
		}
		if (!shared.includes(service)) {
			onAddService(service);
			return;
		}
		commit(withService(enabled, service), service, "on");
	};

	return (
		<div className="space-y-2">
			<AccountServiceToggles
				providerName={providerName}
				offered={offered}
				enabled={enabled}
				consented={shared}
				disabled={save.isPending}
				calendarActions={
					onChooseCalendars && (
						<div className="mt-2">
							<ChooseCalendars onClick={onChooseCalendars} />
						</div>
					)
				}
				onRequestChange={requestChange}
			/>
			{refusal && (
				<FailureAlert
					title={refusalTitle(refusal)}
					error={refusal.message}
					reportHref={reportHref(refusal)}
				/>
			)}
			{account.signIn && signedInServicesOf(account).length === 0 && (
				<div className="[&_button]:h-11 desktop:[&_button]:h-8">
					<RemoveSignIn accountId={account.accountId} signIn={account.signIn} />
				</div>
			)}
		</div>
	);
}
