import {
	accountDetailOperationsUpdateAccountMutation,
	configOperationsGetConfigQueryKey,
} from "@remit/api-http-client/@tanstack/react-query.gen.ts";
import type { RemitImapAccountResponse } from "@remit/api-http-client/types.gen.ts";
import {
	type AccountService,
	type AccountServiceIntent,
	Button,
	formatErrorMessage,
} from "@remit/ui";
import { CalendarDays } from "@remit/ui/icons";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { rereadEvents } from "../../hooks/calendar/useCalendars";
import { invalidateSidebar } from "../../lib/sidebar";
import { SERVICES, sharedServicesOf } from "../../lib/sign-in";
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

export const ChooseCalendars = ({ onClick }: { onClick: () => void }) => (
	<Button variant="secondary" className="h-11 desktop:h-8" onClick={onClick}>
		<CalendarDays />
		Choose calendars
	</Button>
);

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
		<AccountServicesCard
			providerName={providerName}
			offered={offered}
			enabled={enabled}
			consented={shared}
			disabled={save.isPending}
			refusal={refusal}
			calendarActions={
				onChooseCalendars && (
					<div className="mt-2">
						<ChooseCalendars onClick={onChooseCalendars} />
					</div>
				)
			}
			onRequestChange={requestChange}
		/>
	);
}
