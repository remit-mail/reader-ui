import type { RemitImapFilterResponse } from "@remit/api-http-client/types.gen.ts";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { expect, fireEvent, userEvent, waitFor, within } from "storybook/test";
import { FiltersList } from "./FiltersList";

const NOW = Date.parse("2026-09-25T12:00:00Z");

const meta: Meta<typeof FiltersList> = {
	title: "Playground/Shipped/Settings/Filters/FiltersList",
	component: FiltersList,
	parameters: { layout: "padded" },
	decorators: [
		(Story) => (
			<div className="mx-auto max-w-md">
				<Story />
			</div>
		),
	],
	args: {
		mailboxName: (mailboxId: string) =>
			mailboxId === "mbx-invoices" ? "Invoices" : undefined,
		labelById: new Map(),
		onEdit: () => undefined,
		onDelete: () => undefined,
		onToggle: () => undefined,
		onRunNow: () => undefined,
		now: NOW,
	},
};
export default meta;

type Story = StoryObj<typeof FiltersList>;

const makeFilter = (
	overrides: Partial<RemitImapFilterResponse>,
): RemitImapFilterResponse => ({
	filterId: "flt-1",
	accountConfigId: "acc-1",
	name: "Invoices",
	scope: "Standing",
	state: "Active",
	disabledReason: "None",
	ruleChangedAt: 0,
	actionChangedAt: 0,
	matchOperator: "And",
	literalClauses: [{ field: "From", value: "billing@example.com" }],
	actionLabelId: "None",
	actionMailboxId: "mbx-invoices",
	createdAt: 0,
	updatedAt: 0,
	priority: 0,
	stop: false,
	rule: { version: 1, test: { test: "allof", tests: [] } },
	...overrides,
});

const disabled = (
	reason: RemitImapFilterResponse["disabledReason"],
	overrides: Partial<RemitImapFilterResponse> = {},
): RemitImapFilterResponse[] => [
	makeFilter({ state: "Disabled", disabledReason: reason, ...overrides }),
];

export const Active: Story = {
	args: { filters: [makeFilter({})] },
};

export const TurnedOffByUser: Story = {
	args: { filters: disabled("UserDisabled") },
};

export const AwaitingFolder: Story = {
	args: { filters: disabled("AwaitingFolder", { actionMailboxId: "None" }) },
};

export const FolderCreateFailed: Story = {
	args: {
		filters: disabled("FolderCreateFailed", { actionMailboxId: "None" }),
	},
};

export const FolderMissing: Story = {
	args: {
		filters: disabled("FolderMissing", { actionMailboxId: "mbx-deleted" }),
	},
};

export const Toggling: Story = {
	args: {
		filters: disabled("UserDisabled"),
		togglingFilterId: "flt-1",
	},
};

export const RunNowRunning: Story = {
	args: {
		filters: [makeFilter({})],
		runFilterId: "flt-1",
		runStatus: { kind: "running" },
	},
};

export const RunNowDone: Story = {
	args: {
		filters: [makeFilter({})],
		runFilterId: "flt-1",
		runStatus: {
			kind: "done",
			matched: 3,
			applied: 3,
			remaining: 0,
			isContinued: false,
		},
	},
};

export const RunNowMatchedNothing: Story = {
	args: {
		filters: [makeFilter({})],
		runFilterId: "flt-1",
		runStatus: {
			kind: "done",
			matched: 0,
			applied: 0,
			remaining: 0,
			isContinued: false,
		},
	},
};

export const RunNowMoreMayMatch: Story = {
	args: {
		filters: [makeFilter({})],
		runFilterId: "flt-1",
		runStatus: {
			kind: "done",
			matched: 500,
			applied: 500,
			remaining: 320,
			isContinued: false,
		},
	},
};

export const OnThePhone: Story = {
	args: {
		...RunNowMoreMayMatch.args,
		filters: [makeFilter({}), makeFilter({ filterId: "flt-2" })],
	},
	globals: { viewport: { value: "mobile", isRotated: false } },
};

/** The second click of a double press lands on the filter that moved up, and leaves it. */
export const DeleteDoublePress: Story = {
	name: "Delete, double press",
	tags: ["!dev"],
	args: {
		filters: ["First", "Second", "Third"].map((name) =>
			makeFilter({ filterId: name, name }),
		),
	},
	render: (args) => {
		const [filters, setFilters] = useState(args.filters);
		return (
			<FiltersList
				{...args}
				filters={filters}
				onDelete={(filterId) =>
					setFilters((held) => held.filter((f) => f.filterId !== filterId))
				}
			/>
		);
	},
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		const deleteButton = (name: string) =>
			canvas.getByRole("button", { name: `Delete filter ${name}` });
		const gone = (name: string) =>
			waitFor(() => expect(canvas.queryByText(name)).toBeNull());

		await fireEvent.click(deleteButton("First"), { detail: 1 });
		await gone("First");
		await fireEvent.click(deleteButton("Second"), { detail: 2 });

		deleteButton("Third").focus();
		await userEvent.keyboard("{Enter}");
		await gone("Third");
		await expect(canvas.getByText("Second")).toBeVisible();

		await fireEvent.click(deleteButton("Second"), { detail: 1 });
		await gone("Second");
	},
};
