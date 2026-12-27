import {
	accountDetailOperationsUpdateAccountMutation,
	configOperationsGetConfigQueryKey,
} from "@remit/api-http-client/@tanstack/react-query.gen.ts";
import type {
	RemitImapAccountResponse,
	RemitImapAccountSignIn,
} from "@remit/api-http-client/types.gen.ts";
import {
	type AccountService,
	type AccountServiceIntent,
	formatErrorMessage,
} from "@remit/ui";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { invalidateSidebar } from "../../lib/sidebar";
import { SERVICES } from "../../lib/sign-in";
import { ChooseCalendars } from "./AccountCalendar";
import {
	type AccountServiceRefusal,
	AccountServicesCard,
} from "./AccountServicesCard";

const withService = (
	services: AccountService[],
	service: AccountService,
): AccountService[] =>
	SERVICES.filter(
		(candidate) => candidate === service || services.includes(candidate),
	);

export interface AccountServicesProps {
	account: RemitImapAccountResponse;
	signIn: RemitImapAccountSignIn;
	offered: AccountService[];
	/** Asks for a service that the provider doesn't share yet. */
	onAddService: (service: AccountService) => void;
	onChooseCalendars?: () => void;
	onRemoveAccount: () => void;
}

export function AccountServices({
	account,
	signIn,
	offered,
	onAddService,
	onChooseCalendars,
	onRemoveAccount,
}: AccountServicesProps) {
	const queryClient = useQueryClient();
	const [refusal, setRefusal] = useState<AccountServiceRefusal | null>(null);

	const save = useMutation({
		...accountDetailOperationsUpdateAccountMutation(),
		onSuccess: () => {
			void invalidateSidebar(queryClient);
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
		if (!signIn.grantedServices.includes(service)) {
			onAddService(service);
			return;
		}
		commit(withService(enabled, service), service, "on");
	};

	return (
		<AccountServicesCard
			providerName={signIn.name}
			offered={offered}
			enabled={enabled}
			consented={signIn.grantedServices}
			disabled={save.isPending}
			refusal={refusal}
			calendarActions={
				onChooseCalendars && <ChooseCalendars onClick={onChooseCalendars} />
			}
			onRequestChange={requestChange}
		/>
	);
}
