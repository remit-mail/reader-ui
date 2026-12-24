import "../../lib/client";
import type { RemitImapFilterResponse } from "@remit/api-http-client/types.gen.ts";
import type { FolderTreeNode, LabelOption } from "@remit/ui";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { delay, HttpResponse, type HttpResponseResolver, http } from "msw";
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

const preview = http.post("/api/accounts/:accountId/organize/preview", () =>
	HttpResponse.json({ matchedCount: 8, messageIds: [] }),
);

const saved = http.patch("/api/accounts/:accountId/filters/:filterId", () =>
	HttpResponse.json(makeFilter()),
);

export const SaveRefused: Story = {
	...EditStandingRule,
	parameters: {
		msw: {
			handlers: [
				preview,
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

/** Takes the subject out of the rule and saves it. */
const saveChange = async () => {
	const page = within(document.body);
	await userEvent.click(
		page.getByRole("button", { name: "Remove Subject clause" }),
	);
	const save = page.getByRole("button", { name: "Save rule" });
	await waitFor(() => expect(save).toBeEnabled());
	await userEvent.click(save);
	return page;
};

const moveExisting = async () => {
	const page = await saveChange();
	await userEvent.click(
		await page.findByRole("button", { name: "Move existing mail" }),
	);
	return page;
};

/** The move of existing mail, as the server answers it. */
const afterMove = (
	start: HttpResponseResolver,
	job: object = {},
	readsStatus = true,
): Story["parameters"] => ({
	msw: {
		handlers: [
			preview,
			saved,
			http.post("/api/accounts/:accountId/organize", start),
			http.get("/api/accounts/:accountId/organize/:organizeJobId", () =>
				readsStatus
					? HttpResponse.json({
							organizeJobId: "job-1",
							state: "Complete",
							matchedCount: 8,
							appliedCount: 8,
							failedCount: 0,
							...job,
						})
					: HttpResponse.error(),
			),
		],
	},
});

const starts: HttpResponseResolver = () =>
	HttpResponse.json({ organizeJobId: "job-1", state: "Running" });

const refuses: HttpResponseResolver = () =>
	HttpResponse.json(
		{ message: "Another move is still running." },
		{ status: 409 },
	);

const PHONE = { viewport: { value: "mobile", isRotated: false } };

/** In a red alert only what went wrong is red. */
const expectOwnColor = async (button: HTMLElement) =>
	expect(getComputedStyle(button).color).toBe(
		getComputedStyle(document.body).color,
	);

export const Saving: Story = {
	...EditStandingRule,
	parameters: {
		msw: {
			handlers: [
				preview,
				http.patch("/api/accounts/:accountId/filters/:filterId", () =>
					delay("infinite"),
				),
			],
		},
	},
	play: async () => {
		const page = await saveChange();
		await expect(await page.findByText("Saving changes…")).toBeVisible();
	},
};

export const MoveOffered: Story = {
	...EditStandingRule,
	parameters: afterMove(starts),
	play: async () => {
		const page = await saveChange();
		await expect(await page.findByText("Rule saved")).toBeVisible();
		await expect(page.getByText(/8 messages match/)).toBeVisible();
	},
};

/** The rule is saved, and nobody knows how much mail it would move. */
export const MoveOfferedWithoutACount: Story = {
	...EditStandingRule,
	parameters: {
		msw: {
			handlers: [
				http.post("/api/accounts/:accountId/organize/preview", () =>
					HttpResponse.error(),
				),
				saved,
			],
		},
	},
	play: async () => {
		const page = await saveChange();
		await expect(await page.findByText("Rule saved")).toBeVisible();
		await expect(page.getByText(/none of it has moved/)).toBeVisible();
		await expect(
			page.getByRole("button", { name: "Move existing mail" }),
		).toBeVisible();
	},
};

export const Moving: Story = {
	...EditStandingRule,
	parameters: afterMove(starts, { state: "Running", appliedCount: 3 }),
	play: async () => {
		const page = await moveExisting();
		await expect(await page.findByText("Moving existing mail…")).toBeVisible();
	},
};

/** The rule is saved, and the server refused the move. */
export const MoveRefused: Story = {
	...EditStandingRule,
	parameters: afterMove(refuses),
	play: async () => {
		const page = await moveExisting();
		await expect(
			await page.findByText("Rule saved — the move didn't start"),
		).toBeVisible();
		await expect(page.getByText(/Another move is still running/)).toBeVisible();
		await expect(page.getByRole("button", { name: "Try again" })).toBeVisible();
		await expectOwnColor(page.getByRole("button", { name: "Not now" }));
	},
};

export const MoveRefusedOnThePhone: Story = {
	...MoveRefused,
	globals: PHONE,
};

export const MoveNotConfirmed: Story = {
	...EditStandingRule,
	parameters: afterMove(() => HttpResponse.error()),
	play: async () => {
		const page = await moveExisting();
		await expect(
			await page.findByText("Rule saved — Remit isn't sure the move started"),
		).toBeVisible();
	},
};

export const MoveNotConfirmedOnThePhone: Story = {
	...MoveNotConfirmed,
	globals: PHONE,
};

export const MoveFailed: Story = {
	...EditStandingRule,
	parameters: afterMove(starts, {
		state: "Failed",
		appliedCount: 3,
		errorMessage: "The mail server closed the connection.",
	}),
	play: async () => {
		const page = await moveExisting();
		await expect(await page.findByText("Move failed")).toBeVisible();
		await expect(page.getByText(/^3 of 8 moved\./)).toBeVisible();
		await expect(page.getByRole("button", { name: "Try again" })).toBeVisible();
		await expectOwnColor(page.getByRole("button", { name: "Done" }));
	},
};

export const MoveFailedOnThePhone: Story = {
	...MoveFailed,
	globals: PHONE,
};

export const MoveLeftMailBehind: Story = {
	...EditStandingRule,
	parameters: afterMove(starts, {
		matchedCount: 1284,
		appliedCount: 1200,
		failedCount: 84,
		errorMessage: "The mail server closed the connection.",
	}),
	play: async () => {
		const page = await moveExisting();
		await expect(await page.findByText("Some mail stayed put")).toBeVisible();
		await expect(
			page.getByText(/^1,200 of 1,284 moved · 84 failed\./),
		).toBeVisible();
		await expect(page.getByRole("button", { name: "Try again" })).toBeVisible();
	},
};

export const MoveLeftMailBehindOnThePhone: Story = {
	...MoveLeftMailBehind,
	globals: PHONE,
};

export const MoveProgressUnknown: Story = {
	...EditStandingRule,
	parameters: afterMove(starts, {}, false),
	play: async () => {
		const page = await moveExisting();
		await expect(
			await page.findByText(
				"Rule saved — its progress over your existing mail is unknown",
			),
		).toBeVisible();
		await expect(
			page.getByRole("button", { name: "Check again" }),
		).toBeVisible();
	},
};

export const MoveProgressUnknownOnThePhone: Story = {
	...MoveProgressUnknown,
	globals: PHONE,
};

export const MoreMayMatch: Story = {
	...EditStandingRule,
	parameters: afterMove(starts, {
		matchedCount: 500,
		appliedCount: 500,
		remainingCount: 320,
		nextPosition: "p500",
	}),
	play: async () => {
		const page = await moveExisting();
		await expect(await page.findByText("More mail may match")).toBeVisible();
		await expect(page.getByRole("button", { name: "Continue" })).toBeVisible();
	},
};
