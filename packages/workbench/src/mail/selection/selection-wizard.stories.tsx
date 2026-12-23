import { matchDoorLabel } from "@remit/ui";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { HttpResponse, http } from "msw";
import { applyRequestHandlers } from "msw-storybook-addon";
import { expect, userEvent, waitFor, within } from "storybook/test";
import { AppStory } from "@/mocks/story-frame/AppStory";
import { heldAddressSearch } from "@/mocks/story-frame/address-search";
import { mailHandlers } from "@/mocks/story-frame/mail-handlers";
import {
	fullNav,
	mailboxIdFor,
	mailWorld,
	PERSONAL,
	WORK,
} from "@/mocks/story-frame/mail-world";
import { longPress } from "@/mocks/story-frame/touch";

const inbox = `/mail/${mailboxIdFor(WORK, "Inbox")}`;
const desktop = { viewport: { value: "desktop", isRotated: false } };

const meta = {
	title: "Mail/Selection & bulk",
	component: AppStory,
	args: { url: inbox },
	parameters: {
		layout: "fullscreen",
		msw: { handlers: mailHandlers(mailWorld()) },
	},
	globals: desktop,
} satisfies Meta<typeof AppStory>;
export default meta;

type Story = StoryObj<typeof meta>;

const page = () => within(document.body);

const rows = (): HTMLElement[] =>
	Array.from(document.querySelectorAll<HTMLElement>("[data-list-row]"));

const tick = async (count: number) => {
	await page().findByText("Q3 planning");
	for (const row of rows().slice(0, count)) {
		const toggle = row.querySelector<HTMLElement>(
			'[aria-label="Select message"]',
		);
		if (toggle) await userEvent.click(toggle);
	}
	await page().findByText(`${count} messages selected`);
};

const openWizard = async (count: number, verb: string) => {
	await tick(count);
	await userEvent.click(page().getByRole("button", { name: verb }));
};

const cont = () =>
	userEvent.click(page().getByRole("button", { name: "Continue" }));

export const OrganizeTickedRows: Story = {
	play: async () => {
		await openWizard(3, "Organize selected messages");
		await expect(
			await page().findByRole("heading", { name: "Apply to" }),
		).toBeVisible();
		await expect(page().getByText(matchDoorLabel("selected", 3))).toBeVisible();
		await expect(
			page().getByText(matchDoorLabel("properties", 3)),
		).toBeVisible();
	},
};

export const OrganizePropertiesDoor: Story = {
	tags: ["!dev"],
	play: async () => {
		await openWizard(3, "Organize selected messages");
		await userEvent.click(
			await page().findByText(matchDoorLabel("properties", 3)),
		);
		await cont();
		await expect(
			await page().findByRole("heading", { name: "Properties" }),
		).toBeVisible();
	},
};

const senders = heldAddressSearch(mailWorld());

/**
 * An arrow and Enter before the known senders are there leave the form open. The
 * pick then fills the value, and the next Enter saves the clause.
 */
export const OrganizeSendersStillLoading: Story = {
	tags: ["!dev"],
	parameters: { msw: { handlers: senders.handlers } },
	beforeEach: senders.hold,
	play: async () => {
		await openWizard(2, "Organize selected messages");
		await userEvent.click(
			await page().findByText(matchDoorLabel("properties", 2)),
		);
		await cont();
		await userEvent.click(
			await page().findByRole("button", { name: "Add clause" }),
		);
		const input = page().getByRole("combobox", { name: "Clause value" });
		await userEvent.type(input, "grace{ArrowDown}{Enter}");
		await expect(input).toBeVisible();
		await expect(input).toHaveValue("grace");

		senders.answer();
		// A click, because the list may open on its first option for the early arrow.
		await userEvent.click(
			await page().findByRole("option", { name: /Grace Tollmere/ }),
		);
		await expect(input).toHaveValue("grace@example.org");

		await userEvent.keyboard("{Enter}");
		await expect(input).not.toBeInTheDocument();
		await expect(page().getByText("grace@example.org")).toBeVisible();
	},
};

export const JumpBackTwoSteps: Story = {
	tags: ["!dev"],
	play: async () => {
		await openWizard(3, "Organize selected messages");
		await userEvent.click(
			await page().findByText(matchDoorLabel("properties", 3)),
		);
		await cont();
		await page().findByRole("heading", { name: "Properties" });
		await cont();
		await page().findByRole("heading", { name: "Folder" });
		await userEvent.click(
			page().getByRole("button", { name: /^Step 1: Apply to/ }),
		);
		await page().findByRole("heading", { name: "Apply to" });
		await expect(window.__TSR_ROUTER__?.state.location.search).toMatchObject({
			wizard: "match",
		});
	},
};

/** The wizard closes itself once the mail is gone, and says nothing. */
export const Delete: Story = {
	beforeEach: () =>
		applyRequestHandlers(mailHandlers(mailWorld(), { remembersMoves: true })),
	play: async () => {
		await openWizard(2, "Move selected messages to Trash");
		await page().findByRole("heading", { name: "Apply to" });
		await userEvent.click(page().getByRole("button", { name: "Delete" }));
		await waitFor(() => expect(page().queryByRole("dialog")).toBeNull());
		await waitFor(() => expect(page().queryByText("Q3 planning")).toBeNull());
	},
};

export const MoveFolder: Story = {
	tags: ["!dev"],
	play: async () => {
		await openWizard(2, "Move selected messages");
		await page().findByRole("heading", { name: "Apply to" });
		await cont();
		await expect(
			await page().findByRole("heading", { name: "Folder" }),
		).toBeVisible();
		await expect(
			await page().findByRole("treeitem", { name: /Archive/ }),
		).toBeVisible();
	},
};

export const MakeThisAFilter: Story = {
	args: { url: `${inbox}?q=invoice` },
	play: async () => {
		await userEvent.click(
			await page().findByRole("button", { name: "Make this a filter" }),
		);
		await expect(
			await page().findByRole("heading", { name: "Properties" }),
		).toBeVisible();
		await waitFor(() =>
			expect(page().getAllByText(/invoice/i).length).toBeGreaterThan(0),
		);
	},
};

export const SearchThenSelect: Story = {
	tags: ["!dev"],
	args: { url: `${inbox}?q=the` },
	play: async () => {
		await page().findByText("Jonas mentioned you in #design");
		for (const row of rows()) {
			const toggle = row.querySelector<HTMLElement>(
				'[aria-label="Select message"]',
			);
			if (toggle) await userEvent.click(toggle);
		}
		await page().findByText("All 2 loaded selected");
		await userEvent.click(
			page().getByRole("button", { name: "Organize selected messages" }),
		);
		await expect(
			await page().findByRole("heading", { name: "Apply to" }),
		).toBeVisible();
		await expect(page().getByText(matchDoorLabel("selected", 2))).toBeVisible();
	},
};

export const MakeThisAFilterFromStarred: Story = {
	tags: ["!dev"],
	args: { url: "/mail/flagged?q=invoice" },
	play: async () => {
		await userEvent.click(
			await page().findByRole("button", { name: "Make this a filter" }),
		);
		await expect(
			await page().findByRole("heading", { name: "Properties" }),
		).toBeVisible();
	},
};

export const Phone: Story = {
	globals: { viewport: { value: "mobileShort", isRotated: false } },
	play: async () => {
		await longPress(await page().findByText("Q3 planning"));
		await page().findByText("1 message selected");
		await userEvent.click(
			page().getByRole("button", { name: "Organize selected messages" }),
		);
		await expect(
			await page().findByRole("heading", { name: "Apply to" }),
		).toBeVisible();
	},
};

const saveRuleFromArchive = async () => {
	await longPress(await page().findByText("Conference talk outline"));
	await userEvent.click(
		await page().findByRole("button", { name: "Organize selected messages" }),
	);
	await userEvent.click(
		await page().findByText(matchDoorLabel("properties", 1)),
	);
	await cont();
	await page().findByRole("heading", { name: "Properties" });
	await cont();
	await userEvent.click(
		await page().findByRole("treeitem", { name: /Receipts/ }),
	);
	await cont();
	await userEvent.click(await page().findByText("Keep doing this"));
	await cont();
	await page().findByRole("heading", { name: "Name" });
	await cont();
	// The matches have to be in: a press before that is held back with a reason.
	await page().findByText("Signed lease attached");
	await userEvent.click(page().getByRole("button", { name: "Save rule" }));
};

const RULE_JOB = "job-rule";

const ruleJobDone = http.get(`*/organize/${RULE_JOB}`, () =>
	HttpResponse.json({
		organizeJobId: RULE_JOB,
		state: "Complete",
		matchedCount: 5,
		appliedCount: 5,
		failedCount: 0,
		remainingCount: 0,
		nextPosition: "",
	}),
);

/**
 * A rule made from mail in Archive. Its own pass covers the inbox, and the ticked
 * mail goes by a move of its own, which the mail server refuses once.
 */
export const RuleSavedMoveBrokeOffOnThePhone: Story = {
	args: { url: `/mail/${mailboxIdFor(PERSONAL, "Archive")}` },
	globals: { viewport: { value: "mobile", isRotated: false } },
	beforeEach: () => {
		let moves = 0;
		applyRequestHandlers([
			http.post("*/api/accounts/:accountId/filters", () =>
				HttpResponse.json({ filterId: "filter", organizeJobId: RULE_JOB }),
			),
			ruleJobDone,
			http.post("*/api/messages/move", () => {
				moves += 1;
				if (moves > 1) return;
				return HttpResponse.json(
					{ message: "The mail server is busy." },
					{ status: 500 },
				);
			}),
			...mailHandlers(mailWorld(fullNav()), { remembersMoves: true }),
		]);
	},
	play: async () => {
		await saveRuleFromArchive();
		await expect(
			await page().findByText("Rule saved — some mail stayed put"),
		).toBeVisible();
		await expect(page().getByText(/^5 of 6 organized/)).toBeVisible();
		await expect(page().queryByText(/Nothing has changed/)).toBeNull();
	},
};

/** Two answers get lost on their way back. The rule is saved, once. */
export const RuleAnswerLostOnThePhone: Story = {
	args: { url: `/mail/${mailboxIdFor(PERSONAL, "Archive")}` },
	globals: { viewport: { value: "mobile", isRotated: false } },
	beforeEach: () => {
		const saved: object[] = [];
		applyRequestHandlers([
			http.post("*/api/accounts/:accountId/filters", async ({ request }) => {
				if (saved.length > 0) throw new Error("the rule was saved twice");
				saved.push({
					...((await request.json()) as object),
					filterId: "filter",
					state: "Active",
				});
				return HttpResponse.error();
			}),
			http.get("*/api/accounts/:accountId/filters", () =>
				HttpResponse.json({ items: saved }),
			),
			http.post("*/api/accounts/:accountId/organize", () =>
				HttpResponse.json({ organizeJobId: RULE_JOB, state: "Pending" }),
			),
			ruleJobDone,
			...mailHandlers(mailWorld(fullNav()), { remembersMoves: true }),
		]);
	},
	play: async () => {
		await saveRuleFromArchive();
		await expect(
			await page().findByText("Remit isn't sure the rule is saved"),
		).toBeVisible();
		await expect(page().queryByText(/Nothing has changed/)).toBeNull();
		const again = page().getByRole("button", { name: "Try again" });
		for (const button of [
			again,
			page().getByRole("button", { name: "Close" }),
			page().getByRole("button", { name: "Exit" }),
		])
			await expect(
				button.getBoundingClientRect().height,
			).toBeGreaterThanOrEqual(44);
	},
};

export const RuleTriedAgainOnThePhone: Story = {
	...RuleAnswerLostOnThePhone,
	tags: ["!dev"],
	play: async (context) => {
		await RuleAnswerLostOnThePhone.play?.(context);
		await userEvent.click(page().getByRole("button", { name: "Try again" }));
		await waitFor(() =>
			expect(page().queryByRole("button", { name: "Exit" })).toBeNull(),
		);
	},
};

/** The mail is in Trash, and the answer that says so got lost. */
export const DeleteAnswerLostOnThePhone: Story = {
	args: { url: "/mail/inbox" },
	globals: { viewport: { value: "mobile", isRotated: false } },
	beforeEach: () => {
		const world = mailWorld(fullNav());
		applyRequestHandlers([
			http.post("*/api/messages/delete", async ({ request }) => {
				const { messageIds } = (await request.json()) as {
					messageIds: string[];
				};
				for (const row of world.threads)
					if (messageIds.includes(row.messageId))
						row.mailboxId = mailboxIdFor(row.accountId, "Trash");
				return HttpResponse.error();
			}),
			...mailHandlers(world, { remembersMoves: true }),
		]);
	},
	play: async () => {
		await longPress(await page().findByText("Q3 planning"));
		await userEvent.click(
			await page().findByRole("button", { name: /^Delete/ }),
		);
		await page().findByRole("heading", { name: "Apply to" });
		await userEvent.click(page().getByRole("button", { name: "Delete" }));
		await expect(
			await page().findByText("Remit isn't sure this worked"),
		).toBeVisible();
		await expect(
			page().getByText("This message may not have been deleted"),
		).toBeVisible();
		await expect(page().queryByText(/Nothing has changed|Couldn't/)).toBeNull();
	},
};
