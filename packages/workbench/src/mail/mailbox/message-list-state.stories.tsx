import {
	FilterSheet,
	inboxFilterConfig,
	MessageListEmpty,
	type MessageListFilter,
} from "@remit/ui";
import type { Meta, StoryObj } from "@storybook/react-vite";
import type { ReactNode } from "react";

const personalFilter: MessageListFilter = {
	label: "Personal mail",
	reach: "whole-folder",
	onClear: () => undefined,
};

/**
 * The inbox behind its filter, collapsed. The filter's identity lives in this
 * summary bar (design D19 S5), which is why a filtered list needs no header of
 * its own to be told apart from the mailbox.
 */
function FilteredShell({ children }: { children: ReactNode }) {
	const preset = inboxFilterConfig();
	return (
		<div className="flex h-full flex-col">
			<FilterSheet
				categories={preset.categories}
				filters={preset.filters}
				selectedCategory="personal"
				activeFilters={new Set<string>()}
				expanded={false}
				onSelectCategory={() => undefined}
				onToggleFilter={() => undefined}
				onClear={() => undefined}
				onExpandedChange={() => undefined}
			>
				<div className="min-h-0 flex-1 overflow-y-auto">{children}</div>
			</FilterSheet>
		</div>
	);
}

/**
 * The review this issue is for: an unfiltered empty mailbox next to a filtered
 * empty one. If these two ever look the same, the fix is invisible.
 *
 * Both panels share the width instead of taking a fixed one, so neither can be
 * pushed off the edge of whatever frames the story.
 */
function EmptyStateComparison() {
	return (
		<div className="flex h-screen w-full gap-4 p-4">
			<div className="min-w-0 flex-1 overflow-hidden border border-border">
				<MessageListEmpty />
			</div>
			<div className="min-w-0 flex-1 overflow-hidden border border-border">
				<FilteredShell>
					<MessageListEmpty filter={personalFilter} scopeLabel="Inbox" />
				</FilteredShell>
			</div>
		</div>
	);
}

const meta: Meta<typeof MessageListEmpty> = {
	title: "Mail/Mailbox",
	component: MessageListEmpty,
	parameters: { layout: "fullscreen" },
};
export default meta;

type Story = StoryObj<typeof MessageListEmpty>;

/** Both empties side by side, full width — no pane frame to clip either one. */
export const EmptyVersusFilteredEmpty: Story = {
	render: () => <EmptyStateComparison />,
};
