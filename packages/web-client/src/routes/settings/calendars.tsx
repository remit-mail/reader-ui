import type {
	RemitImapAccountResponse,
	RemitImapCalendarResponse,
} from "@remit/api-http-client/types.gen.ts";
import { Skeleton } from "@remit/ui";
import { useQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useEffectEvent, useState } from "react";
import { CalendarLoadFailed } from "../../components/calendar/CalendarLoadFailed";
import { CalendarCreateCard } from "../../components/settings/CalendarCreateCard";
import { CalendarDefaultSenderCard } from "../../components/settings/CalendarDefaultSenderCard";
import { CalendarSettingsPanel } from "../../components/settings/CalendarSettingsPanel";
import { CalendarSubscribeCard } from "../../components/settings/CalendarSubscribeCard";
import {
	type CalendarOrigin,
	CalendarSubscriptionStatus,
} from "../../components/settings/CalendarSubscriptionStatus";
import { SettingsPage } from "../../components/settings/SettingsPage";
import { useAddCalendarAttempt } from "../../hooks/calendar/useAddCalendarAttempt";
import { useCalendarCollectionWrites } from "../../hooks/calendar/useCalendarCollectionWrites";
import { useCalendarSubscriptions } from "../../hooks/calendar/useCalendarSubscriptions";
import { useCalendars } from "../../hooks/calendar/useCalendars";
import { configOptions } from "../../lib/config-options";

export const Route = createFileRoute("/settings/calendars")({
	component: CalendarsSettings,
});

const calendarsHelp = (
	<div className="space-y-3">
		<p>
			Each calendar has a name, a time zone its floating times are read in, and
			an address CalDAV clients reach it by. The address is fixed when the
			calendar is added; the name and zone can change. Deleting a calendar
			deletes every event in it. The default calendar is where accepted
			invitations land, so it cannot be deleted.
		</p>
		<p>
			A calendar of a connected account gets its time zone from its provider,
			and goes when the account goes. Turn it off to hide its events.
		</p>
		<p>
			A subscription address lets Apple Calendar, Google Calendar, Outlook and
			Thunderbird show a calendar from here, read-only and kept up to date.
		</p>
		<p>
			Those clients never sign in, so the address itself is the credential.
			Anyone who has it can read the calendar; nobody who has it can change
			anything.
		</p>
		<p>
			Only a hash of the address is stored, so it is shown once and cannot be
			looked up later. Replacing it breaks every subscription built on the old
			one, which is how a shared address is taken back.
		</p>
		<p>
			Subscribing works the other way round: paste another calendar's iCal
			address and its events show here, read-only.
		</p>
	</div>
);

/** Absent for a calendar that is Remit's own. */
const originOf = (
	calendar: RemitImapCalendarResponse,
	accounts: readonly RemitImapAccountResponse[] = [],
): CalendarOrigin | undefined => {
	if (calendar.source === "Subscribed")
		return { kind: "Address", url: calendar.subscriptionUrl };
	if (calendar.source !== "Connected") return undefined;
	const account = accounts.find(
		({ accountId }) => accountId === calendar.accountId,
	);
	return {
		kind: "Account",
		email: account?.email,
		readOnly: calendar.readOnly,
		isAccountOff:
			account !== undefined && !account.syncedServices.includes("Calendar"),
	};
};

function CalendarsSettings() {
	const accounts = useQuery(configOptions()).data?.accounts;
	const {
		calendars,
		collections,
		timeZoneByCalendarId,
		isLoading,
		isListed,
		error,
		retry,
	} = useCalendars();
	const subscriptions = useCalendarSubscriptions();
	const { attempt, subscribe, forget } = useAddCalendarAttempt(isListed);
	// The list shows the new calendar, so nothing is left to tell.
	const isAdded = attempt?.status === "success";
	const letGo = useEffectEvent(forget);
	useEffect(() => {
		if (isAdded) letGo();
	}, [isAdded]);
	const { createCalendar, isWriting } = useCalendarCollectionWrites();
	const [createProblem, setCreateProblem] = useState("");

	return (
		<SettingsPage
			activeId="calendars"
			title="Calendars"
			description="Add, rename and delete calendars, subscribe to a calendar feed, and share one with any client that can subscribe to a URL."
			help={calendarsHelp}
		>
			{isLoading ? (
				<Skeleton
					className="h-24"
					aria-busy="true"
					aria-label="Loading calendars"
				/>
			) : !isListed ? (
				<CalendarLoadFailed
					title="Couldn't load your calendars"
					error={error}
					onRetry={retry}
					compact
				/>
			) : (
				<div className="space-y-4">
					<CalendarDefaultSenderCard />
					{calendars.map((calendar) => {
						const collection = collections.find(
							(candidate) => candidate.calendarId === calendar.id,
						);
						const origin = collection && originOf(collection, accounts);
						return (
							<CalendarSettingsPanel
								key={calendar.id}
								calendarId={calendar.id}
								calendarName={calendar.name}
								timezone={timeZoneByCalendarId[calendar.id] ?? ""}
								isConnected={origin?.kind === "Account"}
								origin={
									origin && (
										<CalendarSubscriptionStatus
											calendarName={collection.displayName}
											origin={origin}
											enabled={collection.subscriptionEnabled}
											readAt={
												origin.kind === "Account"
													? collection.subscriptionCheckedAt
													: collection.subscriptionFetchedAt
											}
											error={collection.subscriptionError}
											isBusy={subscriptions.togglingCalendarId === calendar.id}
											actionError={
												subscriptions.toggleFailure.calendarId === calendar.id
													? subscriptions.toggleFailure.error
													: undefined
											}
											onSetEnabled={(enabled) =>
												subscriptions.setEnabled(calendar.id, enabled)
											}
										/>
									)
								}
							/>
						);
					})}
					<CalendarSubscribeCard
						isBusy={attempt?.status === "pending"}
						error={attempt?.error}
						onSubscribe={subscribe}
					/>
					<CalendarCreateCard
						isBusy={isWriting}
						problem={createProblem}
						onCreate={(calendar) => {
							setCreateProblem("");
							return createCalendar(calendar).then((outcome) => {
								if (outcome.kind === "written") return true;
								setCreateProblem(outcome.message);
								return false;
							});
						}}
					/>
				</div>
			)}
		</SettingsPage>
	);
}
