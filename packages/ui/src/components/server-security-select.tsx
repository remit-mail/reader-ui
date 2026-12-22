import type { ServerSecurity } from "../lib/server-security.js";
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from "./ui/select.js";

const OPTIONS: { value: ServerSecurity; label: string }[] = [
	{ value: "tls", label: "TLS/SSL" },
	{ value: "starttls", label: "STARTTLS" },
	{ value: "none", label: "None (insecure)" },
];

export interface ServerSecuritySelectProps {
	id: string;
	value?: ServerSecurity;
	defaultValue?: ServerSecurity;
	onChange?: (security: ServerSecurity) => void;
	disabled?: boolean;
}

export function ServerSecuritySelect({
	id,
	onChange,
	...props
}: ServerSecuritySelectProps) {
	return (
		<Select
			items={OPTIONS}
			onValueChange={(next) => next && onChange?.(next)}
			{...props}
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
