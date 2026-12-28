import { Radio } from "@base-ui/react/radio";
import { RadioGroup } from "@base-ui/react/radio-group";
import { format, parseISO } from "date-fns";
import { useId } from "react";
import { cn } from "../lib/cn.js";
import {
	Field,
	FieldContent,
	FieldDescription,
	FieldError,
	FieldLabel,
} from "./ui/field.js";
import { Input } from "./ui/input.js";

export interface MailAge {
	limited: boolean;
	/** The first day, as yyyy-MM-dd. Empty until there is a whole date. */
	day: string;
}

export const ALL_MAIL: MailAge = { limited: false, day: "" };

const FIRST_DAY = "1970-01-01";
const today = (): string => format(new Date(), "yyyy-MM-dd");

/** Not every phone's date picker keeps to the field's own limits. */
export const mailAgeError = ({ limited, day }: MailAge): string | undefined =>
	limited && (day < FIRST_DAY || day > today())
		? "Choose a date from 1970 up to today."
		: undefined;

export const sameMailAge = (one: MailAge, other: MailAge): boolean =>
	one.limited === other.limited && (!one.limited || one.day === other.day);

/**
 * What the server keeps for an account: the first moment of the day here, with
 * the offset of that day. Empty is all mail.
 */
export const syncFromOf = ({ limited, day }: MailAge): string =>
	limited ? format(parseISO(day), "yyyy-MM-dd'T'HH:mm:ssxxx") : "";

/** The day as it was chosen, also in another time zone. */
export const mailAgeOf = (syncFrom: string): MailAge =>
	syncFrom ? { limited: true, day: syncFrom.slice(0, 10) } : ALL_MAIL;

const RadioItem = ({ className, ...props }: Radio.Root.Props<string>) => (
	<Radio.Root
		className={cn(
			"relative flex size-4 shrink-0 items-center justify-center rounded-full border border-input transition-colors outline-none after:absolute after:-inset-x-3 after:-inset-y-3.5 focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 data-checked:border-primary data-checked:bg-primary dark:bg-input/30 dark:data-checked:bg-primary",
			className,
		)}
		{...props}
	>
		<Radio.Indicator className="size-1.5 rounded-full bg-primary-foreground" />
	</Radio.Root>
);

export interface MailAgeFieldProps {
	value: MailAge;
	error?: string;
	/** The account has no mail in Remit yet. */
	isNew?: boolean;
	onChange: (value: MailAge) => void;
}

/** How much of an account's mail Remit reads. */
export function MailAgeField({
	value,
	error,
	isNew = false,
	onChange,
}: MailAgeFieldProps) {
	const id = useId();
	const limit = () => onChange({ ...value, limited: true });
	return (
		<RadioGroup
			aria-label="How much mail"
			className="grid w-full pb-1"
			value={value.limited ? "limited" : "all"}
			onValueChange={(next) =>
				onChange({ ...value, limited: next === "limited" })
			}
		>
			<Field orientation="horizontal" className="min-h-11 desktop:min-h-9">
				<RadioItem id={`${id}-all`} value="all" />
				<FieldLabel htmlFor={`${id}-all`} className="font-normal">
					Fetch all mail
				</FieldLabel>
			</Field>
			<Field orientation="horizontal">
				<RadioItem
					id={`${id}-limited`}
					value="limited"
					aria-label={`Start synchronizing mail from ${value.day ? format(parseISO(value.day), "d MMMM yyyy") : "a date"}`}
					aria-describedby={`${id}-note`}
					className="mt-3.5! desktop:mt-2!"
				/>
				<FieldContent className="gap-1">
					<div className="flex flex-wrap items-center gap-x-1.5 text-sm">
						<label
							htmlFor={`${id}-limited`}
							className="flex min-h-11 items-center desktop:min-h-8"
						>
							Start synchronizing mail from
						</label>
						<Input
							type="date"
							aria-label="Start date"
							className="h-11 w-40 desktop:h-8"
							min={FIRST_DAY}
							max={today()}
							value={value.day}
							aria-invalid={Boolean(error)}
							aria-describedby={error ? `${id}-error` : undefined}
							// Not on focus: who passes with the Tab key chooses nothing.
							onClick={limit}
							onChange={(event) =>
								onChange({ limited: true, day: event.target.value })
							}
						/>
					</div>
					{error && <FieldError id={`${id}-error`}>{error}</FieldError>}
					<FieldDescription id={`${id}-note`}>
						{isNew
							? "Remit fetches the mail from this day on. Older mail isn't in Remit's lists or search. The mail server keeps everything, and you can change the date later."
							: "Remit fetches the mail from this day on. An earlier date fetches the mail in between, and a later date takes older mail out of Remit. The mail server keeps everything."}
					</FieldDescription>
				</FieldContent>
			</Field>
		</RadioGroup>
	);
}
