import type { MouseEvent, SyntheticEvent } from "react";
import {
	Combobox,
	ComboboxContent,
	ComboboxEmpty,
	ComboboxInput,
	ComboboxItem,
	ComboboxList,
} from "./ui/combobox.js";

export interface TimeZoneComboboxProps {
	id?: string;
	"aria-label"?: string;
	zones: readonly string[];
	value: string;
	onChange: (zone: string) => void;
	/** How a zone reads, where that is not its own name. */
	nameOf?: (zone: string) => string;
	disabled?: boolean;
	className?: string;
}

/** Fabric's searchable zone picker: the list runs to hundreds of names. */
export function TimeZoneCombobox({
	id,
	"aria-label": ariaLabel,
	zones,
	value,
	onChange,
	nameOf,
	disabled,
	className,
}: TimeZoneComboboxProps) {
	const label = nameOf?.(value) ?? value;
	const selectZone = ({ currentTarget }: SyntheticEvent<HTMLInputElement>) => {
		if (currentTarget.value === label) currentTarget.select();
	};
	// The browser would put the caret behind the zone, where a typed city finds
	// nothing.
	const pressZone = (event: MouseEvent<HTMLInputElement>) => {
		if (event.currentTarget.value !== label) return;
		event.preventDefault();
		event.currentTarget.focus();
		selectZone(event);
	};
	return (
		<Combobox
			items={zones}
			value={value}
			onValueChange={(zone: string | null) => {
				if (zone !== null) onChange(zone);
			}}
			itemToStringLabel={nameOf}
			disabled={disabled}
		>
			<ComboboxInput
				id={id}
				aria-label={ariaLabel}
				placeholder="Search a city or region"
				disabled={disabled}
				className={className}
				onFocus={selectZone}
				onMouseDown={pressZone}
			/>
			<ComboboxContent>
				<ComboboxEmpty>
					No time zone matches. Try a city, such as Lisbon.
				</ComboboxEmpty>
				<ComboboxList>
					{(zone: string) => (
						<ComboboxItem key={zone} value={zone}>
							{nameOf?.(zone) ?? zone}
						</ComboboxItem>
					)}
				</ComboboxList>
			</ComboboxContent>
		</Combobox>
	);
}
