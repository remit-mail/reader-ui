import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from "@remit/ui";
import { PROVIDER_PRESETS } from "../lib/provider-presets.js";

const OPTIONS = [
	{ value: "", label: "Custom / other" },
	...PROVIDER_PRESETS.map(({ id, label }) => ({ value: id, label })),
];

export function ProviderSelect({
	id,
	value,
	onChange,
}: {
	id: string;
	value: string;
	onChange: (presetId: string) => void;
}) {
	return (
		<Select
			items={OPTIONS}
			value={value}
			onValueChange={(next) => next !== null && onChange(next)}
		>
			<SelectTrigger id={id} className="w-full">
				<SelectValue />
			</SelectTrigger>
			<SelectContent>
				{OPTIONS.map((option) => (
					<SelectItem key={option.value} value={option.value}>
						{option.label}
					</SelectItem>
				))}
			</SelectContent>
		</Select>
	);
}
