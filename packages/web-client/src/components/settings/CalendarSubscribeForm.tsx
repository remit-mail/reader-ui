/**
 * Subscribing to a calendar by its iCalendar address, the one form that both
 * Settings and the calendar's own "Add calendar" show.
 *
 * The server reads the feed before it creates anything, so a refusal here means
 * nothing was added. The address is the password to the calendar, so a refusal
 * is told in this form's own words, by its code. What was typed stays until the
 * calendar was added, wherever the form opens next.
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
import { type FormEvent, useEffect, useId, useRef } from "react";
import { Trans, useTranslation } from "react-i18next";
import { useHoldUpdates } from "../../hooks/useHoldUpdates";
import { useIsDesktop } from "../../hooks/useMediaQuery";
import { codedApiErrorBody } from "../../lib/api";
import { formatNumber } from "../../lib/format";
import {
	type TypedCalendar,
	typeCalendar,
	useTypedCalendar,
} from "../../lib/typed-calendar";
import { inlineLink } from "../../routing";

export interface CalendarSubscribeFormProps {
	isBusy: boolean;
	/** The subscribe the server turned down. */
	error: unknown;
	submitLabel: string;
	busyLabel: string;
	onSubscribe: (request: TypedCalendar) => void;
}

/** The address leads to nothing Remit may read, so waiting doesn't help. */
const NO_CALENDAR = [401, 403, 404, 410];

/** Why the address couldn't be read, where the server says so in words this knows. */
function unreadableText(
	t: TFunction,
	{ reason, httpStatus }: Record<string, unknown>,
): string | undefined {
	const status = Number(httpStatus);
	switch (reason) {
		case "http_status":
			if (NO_CALENDAR.includes(status))
				return t(
					"subscribeCalendar.failedNoCalendar",
					"There is no calendar at this address, or Remit isn't allowed to read it. Copy it again and check that it is the secret one: Google's public address only works for a calendar that everyone can see.",
				);
			if (status === 429 || status >= 500)
				return t(
					"subscribeCalendar.failedSiteFault",
					"The website of this calendar can't send it right now. Try again later. If it still fails, copy the address again.",
				);
			return undefined;
		case "unreachable":
			return t(
				"subscribeCalendar.failedNoConnection",
				"Remit couldn't connect to the website of this calendar. Copy the whole address again. If it is the right one, try again later.",
			);
		case "timeout":
			return t(
				"subscribeCalendar.failedTimeout",
				"This calendar took too long to arrive. Try again later.",
			);
		// Another kind of page, or a calendar that broke off: the answer doesn't say which.
		case "not_a_calendar":
			return t(
				"subscribeCalendar.failedNotACalendar",
				"Remit couldn't read a calendar at this address. Check that it is the address of the calendar itself: Google's ends in .ics. If it is the right one, try again later.",
			);
		case "several_calendars":
			return t(
				"subscribeCalendar.failedSeveral",
				"There is more than one calendar at this address, and Remit adds one at a time. Copy the address of just one of them.",
			);
	}
}

/** What went wrong and what to do next. */
export function failureText(t: TFunction, error: unknown): string {
	const { code, details } = codedApiErrorBody(error) ?? {};
	if (
		code === "invalid_subscription_url" &&
		details?.reason === "address_refused"
	)
		return t(
			"subscribeCalendar.failedRefused",
			"This address can't be used. Remit only adds a calendar from an address on the public internet.",
		);
	if (code === "invalid_subscription_url")
		return t(
			"subscribeCalendar.failedAddress",
			"That isn't the web address of a calendar. Copy the whole address again. It starts with https:// and Google's ends in .ics.",
		);
	if (code === "subscription_unreachable")
		return (
			unreadableText(t, details ?? {}) ??
			t(
				"subscribeCalendar.failedRead",
				"Remit couldn't read a calendar at this address. Copy it again and check that it is the secret one: Google's public address only works for a calendar that everyone can see. If it still fails, try again later.",
			)
		);
	// Every host sets its own limit, so the server says what it is.
	if (code === "subscription_too_large")
		return t(
			"subscribeCalendar.failedTooLarge",
			"This calendar is too large for Remit: a calendar can be at most {{limit}} MB. Add a smaller one: in Google you can make a new calendar, copy only the events you need to it, and add that one.",
			{ limit: formatNumber(Number(details?.maxMegabytes)) },
		);
	return t(
		"subscribeCalendar.failedOther",
		"Remit couldn't do this right now. Check your connection and try again.",
	);
}

function GoogleSteps() {
	const { t } = useTranslation("common", { useSuspense: false });
	const isDesktop = useIsDesktop();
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
							// The steps need a computer, and a phone may open Google's app.
							a: isDesktop ? (
								// biome-ignore lint/a11y/useAnchorContent: Trans puts the text in
								<a
									href="https://calendar.google.com/"
									target="_blank"
									rel="noreferrer"
									className={inlineLink}
								/>
							) : (
								<span />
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
	submitLabel,
	busyLabel,
	onSubscribe,
}: CalendarSubscribeFormProps) {
	const { t } = useTranslation("common", { useSuspense: false });
	const nameId = useId();
	const urlId = useId();
	const isDesktop = useIsDesktop();
	const address = useRef<HTMLInputElement>(null);
	const refusal = useRef<HTMLDivElement>(null);
	const { displayName, url } = useTypedCalendar();
	useHoldUpdates(displayName !== "" || url !== "");
	const openedOn = useRef(error);

	useEffect(() => {
		if (!error) return;
		// On a phone the keyboard would come up over the refusal. A form that opens
		// on one can do so by itself, and a key meant for the page would end up in
		// the address.
		if (isDesktop && error !== openedOn.current)
			address.current?.focus({ preventScroll: true });
		refusal.current?.scrollIntoView({ block: "nearest" });
	}, [error, isDesktop]);

	const submit = (event: FormEvent) => {
		event.preventDefault();
		onSubscribe({ displayName, url });
	};

	return (
		<form className="space-y-4" onSubmit={submit}>
			<p className="text-dense text-muted-foreground">
				{t(
					"subscribeCalendar.intro",
					"Paste the secret address of a Google calendar, or the iCal address of any other one. It shows here read-only.",
				)}{" "}
				{t(
					"subscribeCalendar.refreshes",
					"Changes show when you open your calendar, and while it stays open.",
				)}
			</p>
			<GoogleSteps />
			<Field>
				<FieldLabel htmlFor={urlId}>
					{t("subscribeCalendar.address", "Calendar address")}
				</FieldLabel>
				<Input
					ref={address}
					id={urlId}
					type="url"
					required
					className="h-11 desktop:h-8"
					aria-describedby={`${urlId}-hint`}
					value={url}
					maxLength={2048}
					disabled={isBusy}
					onChange={(event) => typeCalendar({ url: event.target.value })}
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
					onChange={(event) =>
						typeCalendar({ displayName: event.target.value })
					}
					placeholder={t("subscribeCalendar.nameExample", "Team rota")}
					autoComplete="off"
				/>
			</Field>
			{error !== undefined && error !== null && (
				<FailureAlert
					ref={refusal}
					className="scroll-my-4"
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
				{isBusy ? busyLabel : submitLabel}
			</Button>
		</form>
	);
}
