import {
	accountSignInOperationsDisconnectSignInMutation,
	calendarOperationsListCalendarsQueryKey,
	configOperationsGetConfigQueryKey,
} from "@remit/api-http-client/@tanstack/react-query.gen.ts";
import type { RemitImapAccountResponse } from "@remit/api-http-client/types.gen.ts";
import { Button, ConfirmAction, formatErrorMessage } from "@remit/ui";
import { CalendarDays, CalendarOff, CalendarPlus } from "@remit/ui/icons";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import {
	hasMail,
	mailServerOf,
	mailSignInOf,
	openChangesText,
	type SignInProvider,
	type SignInTask,
	signInOf,
	signInTask,
} from "../../lib/sign-in";

export const ChooseCalendars = ({ onClick }: { onClick: () => void }) => (
	<Button
		variant="secondary"
		className="mt-2 h-11 desktop:h-8"
		onClick={onClick}
	>
		<CalendarDays />
		Choose calendars
	</Button>
);

/**
 * The calendar of a provider, for an account whose mail doesn't come from that
 * sign-in: only the calendar is there, or its mail uses a password. A password
 * account of a provider with a button can add it here.
 */
export function AccountCalendar({
	account,
	providers,
	onChooseCalendars,
	onSignIn,
}: {
	account: RemitImapAccountResponse;
	/** The server's list. */
	providers: SignInProvider[];
	onChooseCalendars: () => void;
	onSignIn: (task: SignInTask) => void;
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

	const signIn = signInOf(account);
	const usesPassword = !mailSignInOf(account);
	if (!signIn) {
		const key = mailServerOf(account)?.signInProvider;
		const provider = providers.find((one) => one.key === key);
		if (!usesPassword || !provider?.services.includes("Calendar")) return null;
		return (
			<section className="rounded-md border border-border bg-card px-3 py-3">
				<Button
					variant="secondary"
					className="h-11 desktop:h-8"
					onClick={() => onSignIn(signInTask(provider, account, ["Calendar"]))}
				>
					<CalendarPlus />
					Add {provider.name} Calendar
				</Button>
			</section>
		);
	}
	if (!usesPassword && hasMail(account)) return null;

	return (
		<section className="rounded-md border border-border bg-card px-3 py-3">
			<p className="text-sm font-medium">{signIn.name} Calendar</p>
			<div className="flex flex-wrap items-start gap-2 *:mt-2 [&>div]:max-w-none [&>div]:basis-full [&_button]:h-11 desktop:[&_button]:h-8">
				<ChooseCalendars onClick={onChooseCalendars} />
				{usesPassword && (
					<ConfirmAction
						label="Stop using it"
						icon={<CalendarOff />}
						description={[
							`Your ${signIn.name} calendars go from Remit. Your mail stays, and nothing changes at ${signIn.name}.`,
							openChangesText(signIn),
						]
							.filter(Boolean)
							.join(" ")}
						confirmLabel="Stop using it"
						destructive
						pending={disconnect.isPending}
						error={
							disconnect.error
								? formatErrorMessage(disconnect.error)
								: undefined
						}
						onConfirm={() =>
							disconnect.mutate({ path: { accountId: account.accountId } })
						}
					/>
				)}
			</div>
		</section>
	);
}
