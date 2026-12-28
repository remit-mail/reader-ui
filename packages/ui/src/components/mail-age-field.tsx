import { Radio } from "@base-ui/react/radio";
import { RadioGroup } from "@base-ui/react/radio-group";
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
	/** As typed. */
	months: string;
}

export const ALL_MAIL: MailAge = { limited: false, months: "12" };

/** The months the server takes: 1 to 600. */
export const mailAgeError = ({
	limited,
	months,
}: MailAge): string | undefined => {
	const typed = months.trim();
	const fits =
		/^\d+$/.test(typed) && Number(typed) >= 1 && Number(typed) <= 600;
	return limited && !fits ? "Enter a whole number from 1 to 600." : undefined;
};

/** The number the server keeps for an account. 0 is all mail. */
export const syncMonthsOf = ({ limited, months }: MailAge): number =>
	limited ? Number(months) : 0;

export const mailAgeOf = (syncMonths: number): MailAge =>
	syncMonths > 0 ? { limited: true, months: String(syncMonths) } : ALL_MAIL;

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
					aria-label={`Only sync mail from the last ${value.months} months`}
					aria-describedby={`${id}-note`}
					className="mt-3.5! desktop:mt-2!"
				/>
				<FieldContent className="gap-1">
					<div className="flex flex-wrap items-center gap-x-1.5 text-sm">
						<label
							htmlFor={`${id}-limited`}
							className="flex min-h-11 items-center desktop:min-h-8"
						>
							Only sync mail from the last
						</label>
						<span className="flex items-center gap-1.5">
							<Input
								aria-label="Months"
								inputMode="numeric"
								autoComplete="off"
								className="h-11 w-12 px-1 text-center desktop:h-8"
								value={value.months}
								aria-invalid={Boolean(error)}
								aria-describedby={error ? `${id}-error` : undefined}
								// Not on focus: who passes with the Tab key chooses nothing.
								onClick={limit}
								onChange={(event) =>
									onChange({ limited: true, months: event.target.value })
								}
							/>
							{value.months.trim() === "1" ? "month" : "months"}
						</span>
					</div>
					{error && <FieldError id={`${id}-error`}>{error}</FieldError>}
					<FieldDescription id={`${id}-note`}>
						{isNew
							? "Older mail isn't in Remit's lists or search. The mail server keeps everything, and you can change this later."
							: "No older mail comes in, and older mail may leave Remit's lists and search. The mail server keeps everything."}
					</FieldDescription>
				</FieldContent>
			</Field>
		</RadioGroup>
	);
}
