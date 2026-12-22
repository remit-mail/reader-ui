import type { ReactNode } from "react";
import { TriangleAlert } from "../icons.js";

export interface DangerZoneSectionProps {
	title: string;
	description: ReactNode;
	/** The destructive action control (a danger Button). */
	action: ReactNode;
}

/**
 * GitHub-style red offboarding block. Its own section, never bolted into a
 * list — keep markup and labels here so the story and the live route can't
 * drift (#791).
 */
export function DangerZoneSection({
	title,
	description,
	action,
}: DangerZoneSectionProps) {
	return (
		<div className="rounded-sm border border-destructive/50">
			<div className="flex items-center gap-2 border-b border-destructive/30 tint [--c:var(--fabric-bad)] px-row-inset py-2">
				<TriangleAlert className="size-4 text-destructive" />
				<h2 className="text-dense font-semibold text-destructive">
					Danger zone
				</h2>
			</div>
			<div className="flex flex-col gap-3 px-row-inset py-3 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
				<div className="min-w-0">
					<div className="text-dense font-medium text-foreground">{title}</div>
					<p className="text-xs text-muted-foreground">{description}</p>
				</div>
				<div className="shrink-0">{action}</div>
			</div>
		</div>
	);
}
