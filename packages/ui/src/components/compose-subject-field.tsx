import { useId } from "react";
import { Input } from "./ui/input.js";
import { Label } from "./ui/label.js";

export interface ComposeSubjectFieldProps {
	value: string;
	onChange: (value: string) => void;
}

export const ComposeSubjectField = ({
	value,
	onChange,
}: ComposeSubjectFieldProps) => {
	const id = useId();
	return (
		<div className="flex items-start gap-2">
			<Label htmlFor={id} className="h-8 w-12 shrink-0 text-muted-foreground">
				Subj:
			</Label>
			<Input
				id={id}
				value={value}
				onChange={(e) => onChange(e.target.value)}
				className="flex-1"
				placeholder="Subject"
				data-subject-field
			/>
		</div>
	);
};
