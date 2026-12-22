export const ComposeBodySkeleton = () => (
	<div
		aria-hidden="true"
		data-testid="compose-body-skeleton"
		className="min-h-[120px] px-3 py-2"
	>
		<div className="mb-2 h-8 animate-pulse rounded-md bg-muted" />
		<div className="min-h-[80px] animate-pulse rounded-md bg-muted/50" />
	</div>
);
