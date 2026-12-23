/**
 * Subscribing to a calendar by its iCalendar address, the one form that both
 * Settings and the calendar's own "Add calendar" show.
 *
 * The server reads the feed before it creates anything, so a refusal here means
 * nothing was added. The address is the password to the calendar, so a refusal
 * is told in this form's own words, by its code.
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
import {
	type FormEvent,
	type RefObject,
	useEffect,
	useId,
	useRef,
	useState,
} from "react";
import { Trans, useTranslation } from "react-i18next";
import { useHoldUpdates } from "../../hooks/useHoldUpdates";
import { useIsDesktop } from "../../hooks/useMediaQuery";
import { codedApiErrorBody } from "../../lib/api";
import { formatNumber } from "../../lib/format";
import { inlineLink } from "../../routing";

export interface CalendarSubscribeFormProps {
	isBusy: boolean;
	/** The subscribe the server turned down. */
	error: unknown;
	/** What the form opens with: the request it was closed on. */
	typed?: { displayName: string; subscriptionUrl?: string };
	addressRef?: RefObject<HTMLInputElement | null>;
	submitLabel: string;
	busyLabel: string;
	onSubscribe: (
		request: { displayName: string; url: string },
		onDone: () => void,
	) => void;
}

/** What went wrong and what to do next. */
function failureText(t: TFunction, error: unknown): string {
	const { code, details } = codedApiErrorBody(error) ?? {};
	if (code === "invalid_subscription_url")
		return t(
			"subscribeCalendar.failedAddress",
			"That isn't the web address of a calendar. Copy the whole address again. It starts with https:// and Google's ends in .ics.",
		);
	if (code === "subscription_unreachable")
		return t(
			"subscribeCalendar.failedRead",
			"Remit couldn't read a calendar at this address. Copy it again and check that it is the secret one: Google's public address only works for a calendar that everyone can see. If it still fails, try again later.",
		);
	if (code === "subscription_too_large") {
		const tooLarge = t(
			"subscribeCalendar.failedTooLarge",
			"This calendar is too large for Remit. Add a smaller one: in Google you can make a new calendar, copy only the events you need to it, and add that one.",
		);
		// Every host sets its own limit, so the server says what it is.
		const limit = Number(details?.maxMegabytes);
		if (!(limit > 0)) return tooLarge;
		return `${tooLarge} ${t(
			"subscribeCalendar.largest",
			"A calendar can be at most {{limit}} MB.",
			{ limit: formatNumber(limit) },
		)}`;
	}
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
	typed,
	addressRef,
	submitLabel,
	busyLabel,
	onSubscribe,
}: CalendarSubscribeFormProps) {
	const { t } = useTranslation("common", { useSuspense: false });
	const nameId = useId();
	const urlId = useId();
	const isDesktop = useIsDesktop();
	const formAddress = useRef<HTMLInputElement>(null);
	const address = addressRef ?? formAddress;
	const refusal = useRef<HTMLDivElement>(null);
	const [displayName, setDisplayName] = useState(typed?.displayName ?? "");
	const [url, setUrl] = useState(typed?.subscriptionUrl ?? "");
	useHoldUpdates(displayName !== "" || url !== "");

	useEffect(() => {
		if (!error) return;
		// On a phone the keyboard would come up over the refusal.
		if (isDesktop) address.current?.focus({ preventScroll: true });
		refusal.current?.scrollIntoView({ block: "nearest" });
	}, [error, isDesktop, address]);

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
