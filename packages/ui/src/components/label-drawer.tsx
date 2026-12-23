import { cn } from "../lib/cn.js";
import { isLabelColorValue, labelDotClass } from "../lib/label-color.js";
import { DrawerRow } from "./drawer-row.js";

export interface LabelDrawerProps {
	labels: readonly {
		id: string;
		name: string;
		color: string;
		/** The email has it already. */
		applied: boolean;
	}[];
	onPick: (labelId: string) => void;
}

/** The labels to put on an email, as the phone's drawer shows them. */
export function LabelDrawer({ labels, onPick }: LabelDrawerProps) {
	return (
		<ul aria-label="Labels">
			{labels.map(({ id, name, color, applied }) => (
				<li key={id}>
					<DrawerRow
						icon={
							<span className="flex size-5 shrink-0 items-center justify-center">
								<span
									className={cn(
										"size-2.5 rounded-full",
										labelDotClass[isLabelColorValue(color) ? color : "Default"],
									)}
								/>
							</span>
						}
						label={name}
						unavailable={applied ? "On this email" : undefined}
						onClick={() => onPick(id)}
					/>
				</li>
			))}
		</ul>
	);
}
