export interface ComposeSubjectFieldProps {
	value: string;
	onChange: (value: string) => void;
}

export const ComposeSubjectField = ({
	value,
	onChange,
}: ComposeSubjectFieldProps) => (
	<div className="flex items-start gap-2">
		{/* biome-ignore lint/a11y/noLabelWithoutControl: label is visually adjacent to the sibling input; static id risks duplicates */}
		<label className="text-dense text-muted-foreground shrink-0 w-12 pt-1.5">
			Subj:
		</label>
		<input
			type="text"
			value={value}
			onChange={(e) => onChange(e.target.value)}
			className="flex-1 px-2 py-1.5 border border-input rounded-md bg-background text-dense"
			placeholder="Subject"
			data-subject-field
		/>
	</div>
);
