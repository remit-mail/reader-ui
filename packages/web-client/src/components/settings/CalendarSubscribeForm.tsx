/**
 * Subscribing to a calendar by its iCalendar address, the one form that both
 * Settings and the calendar's own "Add calendar" show.
 *
 * The server reads the feed before it creates anything, so a refusal here means
 * nothing was added. The address is the password to the calendar, so a refusal
 * is told in this form's own words. The one reason taken from the server is why
 * the feed couldn't be read, which by its contract never repeats the address.
 */
import {
	Button,
	FailureAlert,
	Field,
	FieldDescription,
	FieldLabel,
	Input,
} from "@remit/ui";
import { CalendarPlus } from "@remit/ui/icons";
import type { TFunction } from "i18next";
import { type FormEvent, useId, useState } from "react";
import { Trans, useTranslation } from "react-i18next";
import { useHoldUpdates } from "../../hooks/useHoldUpdates";
import { ApiError, codedApiErrorBody } from "../../lib/api";
import { inlineLink } from "../../routing";

export interface CalendarSubscribeFormProps {
	isBusy: boolean;
	/** The subscribe the server turned down. */
	error: unknown;
	onSubscribe: (
		request: { displayName: string; url: string },
		onDone: () => void,
	) => void;
}

/** What went wrong and what to do next. */
function failureText(t: TFunction, error: unknown): string {
	const code = codedApiErrorBody(error)?.code;
	if (code === "invalid_subscription_url")
		return t(
			"subscribeCalendar.failedAddress",
			"That isn't the web address of a calendar. Copy the whole address again. It starts with https:// and Google's ends in .ics.",
		);
	if (code === "subscription_unreachable" && error instanceof ApiError)
		return t("subscribeCalendar.failedRead", {
			defaultValue:
				"Copy the address again and check that it is the secret one: Google's public address only works for a calendar that everyone can see. If it still fails, try again later. The server said: {{reason}}.",
			reason: error.message.replace(/^the calendar was not created: /, ""),
		});
	return t(
		"subscribeCalendar.failedOther",
		"Remit couldn't do this right now. Check your connection and try again.",
	);
}

function GoogleSteps() {
	const { t } = useTranslation("common", { useSuspense: false });
	const titleId = useId();
	return (
		<section aria-labelledby={titleId} className="space-y-2 text-dense">
			<h4 id={titleId} className="font-label">
				{t("subscribeCalendar.stepsTitle", "Find the address in Google")}
			</h4>
			<ol className="list-decimal space-y-1 pl-5 marker:text-muted-foreground">
				<li>
					<Trans
						t={t}
						i18nKey="subscribeCalendar.stepOpen"
						defaults="On a computer, open <a>Google Calendar</a>."
						components={{
							a: (
								// biome-ignore lint/a11y/useAnchorContent: Trans puts the text in
								<a
									href="https://calendar.google.com/"
									target="_blank"
									rel="noreferrer"
									className={inlineLink}
								/>
							),
						}}
					/>
				</li>
				<li>
					{t(
						"subscribeCalendar.stepSettings",
						"At the top right, click the gear, then “Settings”.",
					)}
				</li>
				<li>
					{t(
						"subscribeCalendar.stepCalendar",
						"On the left, under “Settings for my calendars”, click your calendar.",
					)}
				</li>
				<li>
					{t("subscribeCalendar.stepIntegrate", "Click “Integrate calendar”.")}
				</li>
				<li>
					{t(
						"subscribeCalendar.stepCopy",
						"Copy the link under “Secret address in iCal format”.",
					)}
				</li>
			</ol>
			<p className="text-muted-foreground desktop:hidden">
				{t(
					"subscribeCalendar.onPhone",
					"You can also open Remit on that computer and paste it there. The calendar then shows on this device too.",
				)}
			</p>
			<p className="text-muted-foreground">
				{t(
					"subscribeCalendar.notThere",
					"No secret address there? A work or school may have turned off sharing. Ask its administrator.",
				)}
			</p>
		</section>
	);
}

export function CalendarSubscribeForm({
	isBusy,
	error,
	onSubscribe,
}: CalendarSubscribeFormProps) {
	const { t } = useTranslation("common", { useSuspense: false });
	const nameId = useId();
	const urlId = useId();
	const [displayName, setDisplayName] = useState("");
	const [url, setUrl] = useState("");
	useHoldUpdates(displayName !== "" || url !== "");

	const submit = (event: FormEvent) => {
		event.preventDefault();
		onSubscribe({ displayName, url }, () => {
			setDisplayName("");
			setUrl("");
		});
	};

	return (
		<form className="space-y-4" onSubmit={submit}>
			<p className="text-dense text-muted-foreground">
				{t(
					"subscribeCalendar.intro",
					"Paste the secret address of a Google calendar, or the iCal address of any other one. It shows here read-only.",
				)}{" "}
				{t("subscribeCalendar.refreshes", "It refreshes on its own.")}
			</p>
			<GoogleSteps />
			<Field>
				<FieldLabel htmlFor={urlId}>
					{t("subscribeCalendar.address", "Calendar address")}
				</FieldLabel>
				<Input
					id={urlId}
					type="url"
					required
					className="h-11 desktop:h-8"
					aria-describedby={`${urlId}-hint`}
					value={url}
					maxLength={2048}
					disabled={isBusy}
					onChange={(event) => setUrl(event.target.value)}
					placeholder="https://calendar.google.com/calendar/ical/…/basic.ics"
					autoComplete="off"
					spellCheck={false}
				/>
				<FieldDescription id={`${urlId}-hint`}>
					{t(
						"subscribeCalendar.addressHint",
						"This address is the password to the calendar, so don't share it. Remit never shows it in full again.",
					)}
				</FieldDescription>
			</Field>
			<Field>
				<FieldLabel htmlFor={nameId}>
					{t("subscribeCalendar.name", "Calendar name")}
				</FieldLabel>
				<Input
					id={nameId}
					required
					className="h-11 desktop:h-8"
					value={displayName}
					maxLength={140}
					disabled={isBusy}
					onChange={(event) => setDisplayName(event.target.value)}
					placeholder={t("subscribeCalendar.nameExample", "Team rota")}
					autoComplete="off"
				/>
			</Field>
			{error !== undefined && error !== null && (
				<FailureAlert
					title={t("subscribeCalendar.failed", "The calendar was not added.")}
					error={failureText(t, error)}
				/>
			)}
			<Button
				type="submit"
				className="h-11 desktop:h-8"
				disabled={isBusy}
				aria-busy={isBusy}
			>
				<CalendarPlus />
				{isBusy
					? t("subscribeCalendar.busy", "Subscribing…")
					: t("subscribeCalendar.submit", "Subscribe")}
			</Button>
		</form>
	);
}
