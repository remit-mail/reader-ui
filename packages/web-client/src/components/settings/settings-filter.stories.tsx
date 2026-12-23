import "../../lib/client";
import type { RemitImapFilterResponse } from "@remit/api-http-client/types.gen.ts";
import type { FolderTreeNode, LabelOption } from "@remit/ui";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { HttpResponse, http } from "msw";
import { expect, userEvent, waitFor, within } from "storybook/test";
import { BulkRunProvider } from "../mail/BulkRunProvider";
import { RoleAppointmentPromptProvider } from "../mail/RoleAppointmentPromptProvider";
import { ErrorBannerProvider } from "../ui/ErrorBannerProvider";
import { FilterEditorSurface } from "./FilterEditorSurface";

/**
 * `Flows/Settings Filters` — editing a standing filter in the same chip editor
 * the Organize surface uses (RFC 038 D6), rendered from the real web-client
 * component the settings page mounts. Each story opens a persisted filter into
 * the editor: a literal rule and an until-a-date rule.
 */

const ACCOUNT_ID = "acc-1";

// Two folders named Receipts at different depths, and a Trash the account has
// renamed: the destination reads as the user names it and nests where the
// provider puts it.
const FOLDERS: FolderTreeNode[] = [
	{ id: "mbx-inbox", label: "Inbox", path: "INBOX" },
	{ id: "mbx-archive", label: "Archive", path: "INBOX/Archive" },
	{ id: "mbx-receipts", label: "Receipts", path: "INBOX/Receipts" },
	{ id: "mbx-travel", label: "Travel", path: "INBOX/Travel" },
	{
		id: "mbx-travel-receipts",
		label: "Receipts",
		path: "INBOX/Travel/Receipts",
	},
	{ id: "mbx-trash", label: "Trash", path: "INBOX/Prullenbak" },
];

const LABELS: LabelOption[] = [
	{ id: "lbl-receipts", name: "Receipts", color: "Blue" },
	{ id: "lbl-travel", name: "Travel", color: "Green" },
];

const makeFilter = (
	overrides: Partial<RemitImapFilterResponse> = {},
): RemitImapFilterResponse => ({
	filterId: "f-1",
	accountConfigId: ACCOUNT_ID,
	name: "Receipts",
	scope: "Standing",
	state: "Active",
	disabledReason: "None",
	ruleChangedAt: 0,
	actionChangedAt: 0,
	matchOperator: "And",
	literalClauses: [
		{ field: "From", value: "receipts@stripe.com" },
		{ field: "Subject", value: "invoice" },
	],
	actionLabelId: "None",
	actionMailboxId: "mbx-receipts",
	createdAt: 0,
	updatedAt: 0,
	priority: 0,
	stop: false,
	rule: { version: 1, test: { test: "allof", tests: [] } },
	...overrides,
});

/**
 * A bare client with no backend. The editor opens on `loading` and its preview
 * settles to the count region's error state — these stories exercise the editor
 * chrome (chips, read-only lifecycle), not the live count.
 */
function seededClient(): QueryClient {
	return new QueryClient({
		defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
	});
}

/** The surface the settings page opens, over seeded queries. */
function Surface({ filter }: { filter: RemitImapFilterResponse }) {
	return (
		<QueryClientProvider client={seededClient()}>
			<ErrorBannerProvider>
				<RoleAppointmentPromptProvider>
					<BulkRunProvider>
						<FilterEditorSurface
							accountId={ACCOUNT_ID}
							filter={filter}
							folders={FOLDERS}
							labels={LABELS}
							onClose={() => undefined}
						/>
					</BulkRunProvider>
				</RoleAppointmentPromptProvider>
			</ErrorBannerProvider>
		</QueryClientProvider>
	);
}

const meta: Meta = {
	title: "Playground/Shipped/Settings/Filters",
	parameters: { layout: "fullscreen" },
};
export default meta;

type Story = StoryObj;

/** A standing literal filter opened for editing. */
export const EditStandingRule: Story = {
	name: "Edit Standing Rule",
	render: () => <Surface filter={makeFilter()} />,
};

/** A temporary filter — the scope loads as until-a-date with the stored date. */
export const EditUntilADate: Story = {
	name: "Edit Until A Date",
	render: () => (
		<Surface
			filter={makeFilter({
				name: "Conference",
				scope: "Temporary",
				expiresAt: "2027-09-01T23:59:59+00:00",
			})}
		/>
	),
};

export const SaveRefused: Story = {
	...EditStandingRule,
	parameters: {
		msw: {
			handlers: [
				http.post("/api/accounts/:accountId/organize/preview", () =>
					HttpResponse.json({ matchedCount: 8, messageIds: [] }),
				),
				http.patch("/api/accounts/:accountId/filters/:filterId", () =>
					HttpResponse.json(
						{ message: "A filter with that name already exists." },
						{ status: 409 },
					),
				),
			],
		},
	},
	play: async () => {
		const canvas = within(document.body);
		await userEvent.clear(canvas.getByLabelText("Rule name"));
		await userEvent.type(canvas.getByLabelText("Rule name"), "Travel");
		const save = canvas.getByRole("button", { name: "Save rule" });
		await waitFor(() => expect(save).toBeEnabled());
		await userEvent.click(save);
		await expect(
			await canvas.findByText("A filter with that name already exists."),
		).toBeVisible();
	},
};
