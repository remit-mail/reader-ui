import { Button } from "@remit/ui";

interface LoadMoreProps {
	isLoading: boolean;
	hasFailed: boolean;
	onLoadMore: () => void;
}

/** Stands below the mail that is here while there is more of it. */
export const LoadMore = ({
	isLoading,
	hasFailed,
	onLoadMore,
}: LoadMoreProps) => (
	<Button
		variant="ghost"
		className="h-11 w-full text-muted-foreground"
		onClick={onLoadMore}
		disabled={isLoading}
	>
		{isLoading
			? "Loading…"
			: hasFailed
				? "Couldn't load more mail. Try again"
				: "Load more"}
	</Button>
);
