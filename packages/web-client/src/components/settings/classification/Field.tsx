import {
	Field as FabricField,
	FieldDescription,
	FieldError,
	FieldLabel,
} from "@remit/ui";
import type { ReactNode } from "react";

export function Field({
	id,
	label,
	hint,
	error,
	children,
}: {
	id: string;
	label: string;
	hint?: string;
	error?: string;
	children: ReactNode;
}) {
	return (
		<FabricField data-invalid={error !== undefined}>
			<FieldLabel htmlFor={id}>{label}</FieldLabel>
			{children}
			{error && <FieldError id={`${id}-error`}>{error}</FieldError>}
			{hint && <FieldDescription id={`${id}-hint`}>{hint}</FieldDescription>}
		</FabricField>
	);
}

export const describedBy = (id: string, hint: boolean, error: boolean) =>
	[error ? `${id}-error` : "", hint ? `${id}-hint` : ""]
		.filter(Boolean)
		.join(" ") || undefined;
