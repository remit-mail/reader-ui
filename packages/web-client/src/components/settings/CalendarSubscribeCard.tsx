/** Settings › Calendars: the subscribe form in a card of its own (issue #1261). */
import { Card, CardContent, CardHeader, CardTitle } from "@remit/ui";
import { useId } from "react";
import { useTranslation } from "react-i18next";
import {
	CalendarSubscribeForm,
	type CalendarSubscribeFormProps,
} from "./CalendarSubscribeForm";

export function CalendarSubscribeCard(
	props: Pick<CalendarSubscribeFormProps, "isBusy" | "error" | "onSubscribe">,
) {
	const { t } = useTranslation("common", { useSuspense: false });
	const titleId = useId();
	return (
		<Card role="region" aria-labelledby={titleId}>
			<CardHeader>
				<CardTitle>
					<h3 id={titleId}>
						{t("subscribeCalendar.title", "Subscribe to a calendar")}
					</h3>
				</CardTitle>
			</CardHeader>
			<CardContent>
				<CalendarSubscribeForm
					{...props}
					submitLabel={t("subscribeCalendar.submit", "Subscribe")}
					busyLabel={t("subscribeCalendar.busy", "Subscribing…")}
				/>
			</CardContent>
		</Card>
	);
}
