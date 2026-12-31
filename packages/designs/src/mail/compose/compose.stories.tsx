import {
	NO_QUOTABLE_BODY_FORWARD_MESSAGE,
	SMTP_MISSING_MESSAGE,
} from "@remit/ui";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { HttpResponse, http } from "msw";
import { expect, userEvent, waitFor, within } from "storybook/test";
import { AppStory } from "@/mocks/story-frame/AppStory";
import { heldAddressSearch } from "@/mocks/story-frame/address-search";
import {
	composeWorld,
	INBOX,
	LONG_SUBJECT,
	LUNCH_BODY,
	LUNCH_SUBJECT,
	messageUrl,
	PLAIN_DRAFT,
	SCANS_SUBJECT,
	TURNS_SUBJECT,
	threadUrl,
	withoutSmtp,
} from "@/mocks/story-frame/compose-world";
import {
	type MailHandlerOptions,
	mailHandlers,
} from "@/mocks/story-frame/mail-handlers";
import {
	type MailWorld,
	outboxMessage,
	WORK,
} from "@/mocks/story-frame/mail-world";

const world = composeWorld();
const phone = { viewport: { value: "mobile", isRotated: false } };

const meta = {
	title: "Mail/Compose",
	component: AppStory,
	args: { url: `/mail/${INBOX}/compose` },
	parameters: {
		layout: "fullscreen",
		msw: { handlers: mailHandlers(world) },
	},
} satisfies Meta<typeof AppStory>;
export default meta;

type Story = StoryObj<typeof meta>;

const page = () => within(document.body);

const writingSurface = async (holding: string): Promise<HTMLElement> =>
	waitFor(() => {
		const editable = document.querySelector<HTMLElement>(
			"[data-testid=compose-body]",
		);
		if (!editable?.textContent?.includes(holding))
			throw new Error(`the editor does not hold "${holding}" yet`);
		return editable;
	});

const spellMarks = (editable: HTMLElement): AbstractRange[] => {
	const ranges: AbstractRange[] = [];
	CSS.highlights.forEach((highlight, name) => {
		if (name !== "spell-error") return;
		highlight.forEach((range) => {
			if (editable.contains(range.startContainer)) ranges.push(range);
		});
	});
	return ranges;
};

const refusal = async (reason: string) => {
	const title = await page().findByText("Can't send yet");
	await expect(title.parentElement).toHaveTextContent(reason);
};

const sendFromWork = async () => {
	await userEvent.click(await page().findByLabelText("From:"));
	await userEvent.click(
		await page().findByRole("option", { name: "alice.tan@acme.example" }),
	);
};

const composeFirst = (compose: HTMLElement, message: HTMLElement) =>
	expect(
		compose.compareDocumentPosition(message) & Node.DOCUMENT_POSITION_FOLLOWING,
	).toBeTruthy();

export const Blank: Story = {
	play: async () => {
		await expect(
			await page().findByRole("heading", { name: "New Message" }),
		).toBeVisible();
		await expect(page().getByLabelText("To:")).toHaveValue("");
		await expect(page().getByPlaceholderText("Subject")).toHaveValue("");
		await expect(page().getByRole("button", { name: "Send" })).toBeVisible();
	},
};

const contacts = heldAddressSearch(world);

/** The contacts for the last text go as soon as the text changes. */
export const RecipientsStillLoading: Story = {
	tags: ["!dev"],
	parameters: { msw: { handlers: contacts.handlers } },
	beforeEach: contacts.answer,
	play: async () => {
		const input = await page().findByLabelText("To:");
		await userEvent.type(input, "ada");
		await page().findByRole("option", { name: /Ada Fennimore/ });

		contacts.hold();
		await userEvent.type(input, "grace", {
			initialSelectionStart: 0,
			initialSelectionEnd: 3,
		});
		await userEvent.keyboard("{ArrowDown}{Enter}");
		await expect(input).toHaveValue("grace");
		await expect(
			page().queryByRole("button", { name: /^Remove ada/i }),
		).toBeNull();

		// Half an address can read as a whole one, so it waits too.
		await userEvent.clear(input);
		await userEvent.type(input, "ada@acme.exampl{ArrowDown}{Enter}{Enter}");
		await userEvent.tab();
		await expect(input).toHaveValue("ada@acme.exampl");

		contacts.answer();
		await userEvent.click(
			await page().findByRole("option", { name: /Ada Fennimore/ }),
		);
		await expect(
			page().getByRole("button", { name: "Remove ada@acme.example" }),
		).toBeVisible();
	},
};

export const Autosaves: Story = {
	tags: ["!dev"],
	play: async () => {
		await sendFromWork();
		const to = await page().findByLabelText("To:");
		await userEvent.type(to, "ada@acme.example,");
		await userEvent.type(page().getByPlaceholderText("Subject"), "Numbers");
		await expect(await page().findByText("Draft saved")).toBeVisible();
		await expect(
			page().getByRole("heading", { name: "Draft" }),
		).toBeInTheDocument();
	},
};

export const Spellcheck: Story = {
	tags: ["!dev"],
	args: { url: `/mail/${INBOX}/compose/out-misspelt` },
	play: async () => {
		const editable = await writingSurface("Ths report");
		await waitFor(async () => {
			await expect(spellMarks(editable).length).toBeGreaterThan(0);
			await expect(editable).toHaveAttribute("spellcheck", "false");
		});
		await userEvent.click(page().getByTestId("compose-language-chip"));
		const dutch = await waitFor(() => {
			const row = document.querySelector<HTMLElement>(
				'[role="menuitemradio"][lang="nl"]',
			);
			if (!row) throw new Error("the language menu is not open");
			return row;
		});
		await userEvent.click(dutch);
		await waitFor(async () => {
			await expect(editable).toHaveAttribute("spellcheck", "true");
			await expect(spellMarks(editable)).toHaveLength(0);
		});
	},
};

export const OverAnOpenMessage: Story = {
	tags: ["!dev"],
	args: { url: messageUrl("q3-planning") },
	play: async () => {
		const conversation = () =>
			page().queryByRole("heading", { level: 1, name: "Q3 planning" });
		await waitFor(() => expect(conversation()).toBeVisible());

		await userEvent.click(page().getByRole("button", { name: "Compose" }));
		const to = await page().findByLabelText("To:");
		await expect(to).toBeVisible();
		await expect(conversation()).toBeNull();

		await userEvent.type(to, "ada@acme.example");
		const search = page().getByLabelText("Search mail");
		await userEvent.type(search, "invoice");

		await expect(search).toHaveFocus();
		await expect(page().getAllByLabelText("To:")).toHaveLength(1);
		await waitFor(() =>
			expect(
				page().getByRole("button", { name: "Remove ada@acme.example" }),
			).toBeVisible(),
		);
		await expect(conversation()).toBeNull();
	},
};

export const Reply: Story = {
	args: { url: `${messageUrl("lunch")}/reply` },
	play: async () => {
		const subject = await page().findByPlaceholderText("Subject");
		await waitFor(() => expect(subject).toHaveValue(`Re: ${LUNCH_SUBJECT}`));
		await expect(
			page().getByRole("button", { name: "Remove ada@acme.example" }),
		).toBeVisible();
		const messages = page().getByTestId("conversation-messages");
		await composeFirst(subject, messages);
		await expect(
			(await within(messages).findAllByText(LUNCH_BODY))[0],
		).toBeVisible();
	},
};

/** A reply knows who it goes to, so one line says it until a tap opens the fields. */
export const PhoneReply: Story = {
	globals: phone,
	args: { url: `${messageUrl("lunch")}/reply` },
	play: async () => {
		const line = await page().findByRole("button", {
			name: /^To: Ada Fennimore ?From: .+@.+Show recipients/,
		});
		await expect(page().queryByPlaceholderText("Subject")).toBeNull();
		await userEvent.click(line);
		await expect(await page().findByPlaceholderText("Subject")).toHaveValue(
			`Re: ${LUNCH_SUBJECT}`,
		);
	},
};

/** The formatting row waits behind its button, and the text keeps focus. */
export const PhoneFormatting: Story = {
	globals: phone,
	args: { url: `${messageUrl("lunch")}/reply` },
	play: async () => {
		const body = await page().findByTestId("compose-body");
		await expect(page().queryByRole("button", { name: /^Bold/ })).toBeNull();
		await userEvent.click(body);
		await userEvent.click(page().getByRole("button", { name: "Formatting" }));
		await expect(page().getByRole("button", { name: /^Bold/ })).toBeVisible();
		await expect(
			page().getByRole("button", { name: "Plain text" }),
		).toBeVisible();
		await expect(body).toHaveFocus();
	},
};

const OFFERED_TIMES = "Thursday 11 June: 12:30 – 13:00, 15:00 – 15:30";

export const ReplyWithOfferedTimes: Story = {
	tags: ["!dev"],
	args: {
		url: `${messageUrl("lunch")}/reply?body=${encodeURIComponent(OFFERED_TIMES)}`,
	},
	play: async () => {
		const subject = await page().findByPlaceholderText("Subject");
		await waitFor(() => expect(subject).toHaveValue(`Re: ${LUNCH_SUBJECT}`));
		await expect(await writingSurface(OFFERED_TIMES)).toBeVisible();
	},
};

export const Forward: Story = {
	args: { url: `${messageUrl("lunch")}/forward` },
	play: async () => {
		const subject = await page().findByPlaceholderText("Subject");
		await waitFor(() => expect(subject).toHaveValue(`Fwd: ${LUNCH_SUBJECT}`));
		await expect(page().getByLabelText("To:")).toHaveValue("");
		const quote = await page().findByRole("button", {
			name: "Ada Fennimore wrote:",
		});
		await expect(quote).toHaveAttribute("aria-expanded", "false");
		await userEvent.click(quote);
		await expect(await page().findByText(/Forwarded message/)).toBeVisible();
	},
};

export const ReplyOverALongMessage: Story = {
	tags: ["!dev"],
	args: { url: `${messageUrl("billing")}/reply` },
	play: async () => {
		const subject = await page().findByPlaceholderText("Subject");
		await waitFor(() => expect(subject).toHaveValue(`Re: ${LONG_SUBJECT}`));
		const messages = page().getByTestId("conversation-messages");
		await composeFirst(subject, messages);
		await expect(
			await within(messages).findByText(/Point 14\./),
		).toBeInTheDocument();
	},
};

export const ReplyOverAThread: Story = {
	tags: ["!dev"],
	args: { url: `${threadUrl("venue", "venue-3")}/reply` },
	play: async () => {
		const subject = await page().findByPlaceholderText("Subject");
		await waitFor(() => expect(subject).toHaveValue(`Re: ${TURNS_SUBJECT}`));
		const messages = page().getByTestId("conversation-messages");
		await composeFirst(subject, messages);
		const newest = await within(messages).findByText(/Shall I book it/);
		const oldest = await within(messages).findByText(/Two options/);
		await composeFirst(newest, oldest);
	},
};

export const PhoneLongReplyKeepsSendInReach: Story = {
	tags: ["!dev"],
	globals: phone,
	args: { url: `${messageUrl("lunch")}/reply/out-long-reply` },
	play: async () => {
		const editable = await writingSurface("Point 24.");
		await waitFor(() =>
			expect(editable.getBoundingClientRect().height).toBeGreaterThan(
				window.innerHeight,
			),
		);
		const send = page().getByRole("button", { name: "Send" });
		const button = send.getBoundingClientRect();
		await expect(button.top).toBeGreaterThanOrEqual(0);
		await expect(button.bottom).toBeLessThanOrEqual(window.innerHeight);
	},
};

export const PhoneSheet: Story = {
	globals: phone,
	play: async () => {
		const sheet = await page().findByRole("dialog");
		await expect(within(sheet).getByText("New Message")).toBeVisible();
		await expect(within(sheet).getByLabelText("To:")).toBeVisible();
		await expect(
			within(sheet).getByRole("button", { name: "Send" }),
		).toBeVisible();
	},
};

const raiseKeyboard = () => {
	const viewport = window.visualViewport;
	if (!viewport) return;
	Object.defineProperty(viewport, "height", {
		configurable: true,
		get: () => window.innerHeight - 320,
	});
	viewport.dispatchEvent(new Event("resize"));
	return lowerKeyboard;
};

const lowerKeyboard = () => {
	const viewport = window.visualViewport;
	if (!viewport) return;
	Reflect.deleteProperty(viewport, "height");
	viewport.dispatchEvent(new Event("resize"));
};

export const PhoneKeyboardUp: Story = {
	tags: ["!dev"],
	globals: phone,
	beforeEach: raiseKeyboard,
	play: async () => {
		const expand = await page().findByRole("button", {
			name: /Show recipients and subject/,
		});
		await userEvent.click(expand);
		const to = page().getByLabelText("To:");
		await expect(to).toBeVisible();
		await userEvent.type(to, "grace@example.org");
		await expect(page().getByLabelText("To:")).toHaveValue("grace@example.org");
		await expect(
			page().queryByRole("button", { name: /Show recipients and subject/ }),
		).toBeNull();
	},
};

export const PlainText: Story = {
	args: { url: `/mail/${INBOX}/compose/out-plain` },
	play: async () => {
		const editor = await page().findByTestId("compose-body-plain");
		await expect(editor.tagName).toBe("TEXTAREA");
		await waitFor(() => expect(editor).toHaveValue(PLAIN_DRAFT));
	},
};

export const SaveFailed: Story = {
	tags: ["!dev"],
	parameters: {
		msw: { handlers: mailHandlers(world, { draftSave: "refused" }) },
	},
	play: async () => {
		await sendFromWork();
		await userEvent.type(page().getByLabelText("To:"), "ada@acme.example,");
		await expect(await page().findByText("Save failed")).toBeVisible();
		await expect(await page().findByText("Couldn't save draft")).toBeVisible();
	},
};

const FROM_THE_PHONE =
	"Thanks, that works for me. Could we start at ten, though? The room is free until noon.";

/** Each story has its own, because the page keeps the text of the last one. */
const offsite = (id: string) =>
	outboxMessage({
		id,
		accountId: WORK,
		to: "ada@acme.example",
		subject: "Re: Offsite",
		body: PLAIN_DRAFT,
		status: "draft",
		ago: 0,
	});

const changedElsewhere = (id: string) => ({
	args: { url: `/mail/${INBOX}/compose/out-${id}` },
	parameters: {
		msw: {
			handlers: mailHandlers(
				{
					...world,
					outbox: [offsite(id)],
				},
				{ changedElsewhere: FROM_THE_PHONE },
			),
		},
	},
});

/** Nobody's text goes: the one that is typed here isn't saved over the other. */
export const DraftChangedWhileOpen: Story = {
	...changedElsewhere("changed-while-open"),
	play: async () => {
		const editor = await page().findByTestId("compose-body-plain");
		await waitFor(() => expect(editor).toHaveValue(PLAIN_DRAFT));
		await userEvent.type(editor, "See you there.");
		await page().findByText(
			/your text here isn't saved/,
			{},
			{ timeout: 5000 },
		);
		await expect(editor).toHaveFocus();
	},
};

/** Opened again, it shows the newest text, with the way to the one typed here. */
export const DraftChangedElsewhere: Story = {
	...changedElsewhere("changed-elsewhere"),
	play: async (context) => {
		await DraftChangedWhileOpen.play?.(context);
		await userEvent.click(page().getByRole("button", { name: "Close" }));
		await userEvent.click(page().getAllByRole("link", { name: /^Drafts/ })[1]);
		await userEvent.click(await page().findByText("Re: Offsite"));
		await waitFor(() =>
			expect(page().getByTestId("compose-body-plain")).toHaveValue(
				FROM_THE_PHONE,
			),
		);
		await page().findByText(/What you typed here isn't in it/);
		await userEvent.click(
			page().getByRole("button", { name: "Show other text" }),
		);
		await expect(
			page().getByRole("region", { name: "Other text" }),
		).toHaveTextContent(/See you there\./);
	},
};

/** The keyboard covers the alert above Send, so the folded header says it. */
export const PhoneDraftChangedWhileTyping: Story = {
	...changedElsewhere("changed-while-typing"),
	globals: { viewport: { value: "mobileNarrow", isRotated: false } },
	beforeEach: () => lowerKeyboard,
	play: async (context) => {
		await userEvent.click(await page().findByTestId("compose-body-plain"));
		raiseKeyboard();
		await DraftChangedWhileOpen.play?.(context);
		const row = await page().findByTestId("compose-not-saved-row");
		await expect(row.getBoundingClientRect().bottom).toBeLessThan(
			window.visualViewport?.height ?? 0,
		);
		await userEvent.click(
			within(row).getByRole("button", { name: "Show other text" }),
		);
		await expect(
			page().getByRole("region", { name: "Other text" }),
		).toHaveFocus();
	},
};

const offsiteDraft = (id: string, options: MailHandlerOptions) => ({
	args: { url: `/mail/${INBOX}/compose/out-${id}` },
	parameters: {
		msw: {
			handlers: mailHandlers({ ...world, outbox: [offsite(id)] }, options),
		},
	},
});

/** What was typed is a draft of its own once somebody leaves it. */
export const DraftGoneAndLeft: Story = {
	...offsiteDraft("gone", { deletedElsewhere: true }),
	play: async () => {
		const editor = await page().findByTestId("compose-body-plain");
		await waitFor(() => expect(editor).toHaveValue(PLAIN_DRAFT));
		await userEvent.type(editor, "See you there.");
		await page().findByTestId("compose-draft-gone", {}, { timeout: 5000 });
		await userEvent.click(page().getByRole("button", { name: "Close" }));
		await waitFor(() =>
			expect(page().queryByTestId("compose-body-plain")).toBeNull(),
		);
		if (window.innerWidth < 768)
			await userEvent.click(page().getByRole("button", { name: "Mail" }));
		await userEvent.click(
			(await page().findAllByRole("link", { name: /^Drafts/ })).at(
				-1,
			) as Element,
		);
		// While the row says "Saving…" a press doesn't open it.
		await waitFor(() =>
			expect(
				page().getByText("Re: Offsite").closest("button"),
			).toHaveTextContent("To: ada@acme.example"),
		);
		await userEvent.click(page().getByText("Re: Offsite"));
		await waitFor(() =>
			expect(
				page().getByTestId<HTMLTextAreaElement>("compose-body-plain").value,
			).toContain("See you there."),
		);
	},
};

export const PhoneDraftGoneAndLeft: Story = {
	...DraftGoneAndLeft,
	...offsiteDraft("gone-phone", { deletedElsewhere: true }),
	globals: phone,
};

/** Its save was refused, so what was typed is nowhere else and Discard asks. */
export const DiscardNotSaved: Story = {
	...offsiteDraft("discard-not-saved", { draftSave: "refused" }),
	play: async () => {
		const editor = await page().findByTestId("compose-body-plain");
		await waitFor(() => expect(editor).toHaveValue(PLAIN_DRAFT));
		await userEvent.type(editor, "See you there.");
		await page().findByText("Save failed", {}, { timeout: 5000 });
		await userEvent.click(page().getByRole("button", { name: "Discard" }));
		const question = await page().findByRole("dialog", {
			name: "Discard draft?",
		});
		await waitFor(() =>
			expect(
				within(question).getByRole("button", { name: "Keep editing" }),
			).toHaveFocus(),
		);
		await expect((editor as HTMLTextAreaElement).value).toContain(
			"See you there.",
		);
	},
};

export const PhoneDiscardNotSaved: Story = {
	...DiscardNotSaved,
	...offsiteDraft("discard-not-saved-phone", { draftSave: "refused" }),
	globals: phone,
};

export const DiscardFailed: Story = {
	tags: ["!dev"],
	args: { url: `/mail/${INBOX}/compose/out-plain` },
	parameters: {
		msw: { handlers: mailHandlers(world, { draftDiscard: "refused" }) },
	},
	play: async () => {
		await userEvent.click(
			await page().findByRole("button", { name: "Discard" }),
		);
		await expect(
			await page().findByText("Couldn't discard draft"),
		).toBeVisible();
		await expect(
			await page().findByText("The draft is already gone."),
		).toBeVisible();
	},
};

/** Its Send never settles, so no story after it opens this draft. */
export const Sending: Story = {
	tags: ["!dev"],
	args: { url: `/mail/${INBOX}/compose/out-long-reply` },
	parameters: {
		msw: { handlers: mailHandlers(world, { send: "holds" }) },
	},
	play: async () => {
		await expect(
			await page().findByRole("button", { name: "Remove ada@acme.example" }),
		).toBeVisible();
		const send = page().getByRole("button", { name: "Send" });
		await userEvent.click(send);
		await waitFor(() => expect(send).toHaveAttribute("aria-busy", "true"));
	},
};

const sendMisspelt = async () => {
	await page().findByRole("button", { name: "Remove ada@acme.example" });
	await userEvent.click(page().getByRole("button", { name: "Send" }));
};

export const SendUnanswered: Story = {
	args: { url: `/mail/${INBOX}/compose/out-misspelt` },
	parameters: {
		msw: { handlers: mailHandlers(world, { send: "unanswered" }) },
	},
	play: async () => {
		await sendMisspelt();
		await expect(
			await page().findByText("Couldn't send message"),
		).toBeVisible();
		await expect(
			page().getByText(
				"Remit didn't answer. Press Send again. It won't go out twice.",
			),
		).toBeVisible();
		await expect(page().getByRole("button", { name: "Send" })).toBeVisible();
	},
};

export const PhoneSendUnanswered: Story = {
	...SendUnanswered,
	tags: ["!dev"],
	globals: phone,
};

/** The mail is on its way, so there is nothing to ask about. */
export const PhoneClosesWhileSending: Story = {
	tags: ["!dev"],
	globals: phone,
	args: { url: `/mail/${INBOX}/compose/out-misspelt` },
	parameters: {
		msw: { handlers: mailHandlers(world, { send: "holds" }) },
	},
	play: async () => {
		await sendMisspelt();
		await userEvent.keyboard("{Escape}");
		await waitFor(() =>
			expect(page().queryByPlaceholderText("Subject")).toBeNull(),
		);
		await expect(page().queryByText("Discard draft?")).toBeNull();
	},
};

export const SendUnavailable: Story = {
	parameters: {
		msw: { handlers: mailHandlers(withoutSmtp(world)) },
	},
	play: async () => {
		await sendFromWork();
		await expect(
			await page().findByTestId("compose-smtp-missing-banner"),
		).toBeVisible();
		await userEvent.type(page().getByLabelText("To:"), "ada@acme.example,");
		await userEvent.click(page().getByRole("button", { name: "Send" }));
		await refusal(SMTP_MISSING_MESSAGE);
		await expect(page().getByLabelText("To:")).toBeVisible();
	},
};

export const ChooseAnAccount: Story = {
	tags: ["!dev"],
	play: async () => {
		const from = await page().findByLabelText("From:");
		await expect(from).toHaveValue("");
		await userEvent.click(page().getByRole("button", { name: "Send" }));
		await refusal("Choose an account to send from.");
	},
};

export const SendWithNoRecipient: Story = {
	tags: ["!dev"],
	play: async () => {
		await sendFromWork();
		await userEvent.click(page().getByRole("button", { name: "Send" }));
		await refusal("Add a To address before sending.");
		await expect(page().getByLabelText("To:")).toBeVisible();
	},
};

/** Its only content is a picture that is on the web. */
export const NothingToForward: Story = {
	tags: ["!dev"],
	args: { url: `${messageUrl("lunch")}/forward` },
	parameters: {
		msw: {
			handlers: mailHandlers(
				composeWorld({
					bodies: {
						"msg-lunch": '<img src="https://pictures.example/menu.png">',
					},
				}),
			),
		},
	},
	play: async () => {
		await expect(
			await page().findByTestId("compose-quote-missing"),
		).toBeVisible();
		await userEvent.type(page().getByLabelText("To:"), "ada@acme.example,");
		await userEvent.click(page().getByRole("button", { name: "Send" }));
		await refusal(NO_QUOTABLE_BODY_FORWARD_MESSAGE);
	},
};

type BodyPart = MailWorld["files"][string][number];

const MEGABYTE = 1024 * 1024;

const file = (
	partPath: string,
	mediaType: BodyPart["mediaType"],
	mediaSubtype: string,
	dispositionFilename: string,
	sizeOctets: number,
): BodyPart => ({
	bodyPartId: `part-${partPath}`,
	partPath,
	mediaType,
	mediaSubtype,
	sizeOctets,
	isMultipart: false,
	disposition: "attachment",
	isAttachment: true,
	dispositionFilename,
	contentUrl: `/content/${partPath}`,
});

const plan = file("2", "APPLICATION", "PDF", "plan.pdf", 48_000);
const map: BodyPart = {
	...file("3", "IMAGE", "PNG", "map.png", 24_000),
	contentId: "<map@acme.example>",
	disposition: "inline",
	isAttachment: false,
};
const film = file("4", "VIDEO", "MP4", "site-survey.mp4", 31 * MEGABYTE);

const lunchWith = (...files: BodyPart[]) =>
	composeWorld({
		bodies: {
			"msg-lunch": `<p>${LUNCH_BODY}</p><img src="cid:map@acme.example" alt="Map">`,
		},
		files: { "msg-lunch": files },
	});

const forwardLunch = (
	files: BodyPart[],
	options?: MailHandlerOptions,
): Pick<Story, "args" | "parameters"> => ({
	args: { url: `${messageUrl("lunch")}/forward` },
	parameters: { msw: { handlers: mailHandlers(lunchWith(...files), options) } },
});

const attachments = () =>
	page()
		.queryAllByTestId("compose-attachment")
		.map((row) => row.dataset.state);

const addRecipient = async () => {
	await userEvent.type(
		await page().findByLabelText("To:"),
		"ada@acme.example,",
	);
};

/** They are listed at once, and are on the draft as soon as there is one. */
export const ForwardWithFiles: Story = {
	...forwardLunch([plan, map]),
	play: async () => {
		await waitFor(() => expect(attachments()).toEqual(["waiting", "waiting"]));
		await expect(page().queryByTestId("compose-refused-files")).toBeNull();
		await addRecipient();
		await waitFor(
			() => expect(attachments()).toEqual(["attached", "attached"]),
			{ timeout: 5000 },
		);
	},
};

export const PhoneForwardWithFiles: Story = {
	...ForwardWithFiles,
	globals: phone,
};

/** Typing goes on while the files are added. */
export const ForwardAddsFiles: Story = {
	tags: ["!dev"],
	...forwardLunch([plan, map], { forwardFile: "holds" }),
	play: async () => {
		await addRecipient();
		await waitFor(() => expect(attachments()).toEqual(["adding", "waiting"]), {
			timeout: 5000,
		});
		await userEvent.type(await writingSurface(""), "See the plan.");
		await expect(await writingSurface("See the plan.")).toBeVisible();
	},
};

/** The person sees which file stays behind and why, and goes on without it. */
export const ForwardWithARefusedFile: Story = {
	...forwardLunch([film, plan]),
	play: async () => {
		await addRecipient();
		const notice = await page().findByTestId(
			"compose-refused-files",
			undefined,
			{
				timeout: 5000,
			},
		);
		await expect(notice).toHaveTextContent(
			'"site-survey.mp4" can\'t come along',
		);
		await expect(await page().findByRole("alert")).toHaveTextContent(
			/over the 25/,
		);
		await waitFor(() => expect(attachments()).toEqual(["failed", "attached"]));
		await userEvent.click(page().getByRole("button", { name: "Send" }));
		await refusal('"site-survey.mp4" can\'t come along.');
		await expect(
			page().getByRole("button", { name: "Go on without it" }),
		).toHaveFocus();
	},
};

export const PhoneForwardWithARefusedFile: Story = {
	...ForwardWithARefusedFile,
	globals: phone,
};

export const ForwardWithoutTheRefusedFile: Story = {
	tags: ["!dev"],
	...forwardLunch([film, plan]),
	play: async () => {
		await addRecipient();
		await userEvent.click(
			await page().findByRole(
				"button",
				{ name: "Go on without it" },
				{ timeout: 5000 },
			),
		);
		await waitFor(() => expect(attachments()).toEqual(["attached"]));
		await expect(page().queryByTestId("compose-refused-files")).toBeNull();
		// Its next save would find no draft in the next story, which then gets this text.
		await userEvent.click(page().getByRole("button", { name: "Discard" }));
	},
};

/** The connection is gone: the file can be tried again, and Send tries it too. */
export const PhoneForwardStopsHalfway: Story = {
	tags: ["!dev"],
	...forwardLunch([plan, map], { forwardFile: "unanswered" }),
	globals: phone,
	play: async () => {
		await addRecipient();
		await waitFor(() => expect(attachments()).toEqual(["failed", "waiting"]), {
			timeout: 5000,
		});
		await expect(
			page().getByRole("button", { name: "Try again" }),
		).toBeVisible();
	},
};

/** Another tab changed From or threw the draft away while the files were added. */
export const PhoneForwardDraftIsGone: Story = {
	...forwardLunch([plan, map], { forwardFile: "draftIsGone" }),
	globals: phone,
	play: async () => {
		await addRecipient();
		await expect(
			await page().findByTestId("compose-draft-gone", undefined, {
				timeout: 5000,
			}),
		).toBeVisible();
		await expect(page().queryByTestId("compose-refused-files")).toBeNull();
		await expect(page().queryByTestId("compose-attachment-error")).toBeNull();
	},
};

const manyFiles = Array.from({ length: 14 }, (_, index) =>
	file(
		`${index + 2}`,
		"APPLICATION",
		"PDF",
		`chapter-${index + 1}.pdf`,
		90_000,
	),
);

/** The address and the text stay in view, whatever the number of files. */
export const PhoneForwardManyFiles: Story = {
	...forwardLunch(manyFiles),
	globals: { viewport: { value: "mobileNarrow", isRotated: false } },
	play: async () => {
		await waitFor(() => expect(attachments()).toHaveLength(manyFiles.length));
		const text = (await writingSurface("")).getBoundingClientRect();
		const to = page().getByLabelText("To:").getBoundingClientRect();
		await expect(to.top).toBeGreaterThanOrEqual(0);
		await expect(text.top).toBeGreaterThan(to.bottom);
		await expect(window.innerHeight - text.top).toBeGreaterThan(120);
	},
};

const halfway = lunchWith(...manyFiles);

/** A forward that stopped halfway is completed when it is opened again. */
export const PhoneForwardOpenedAgain: Story = {
	args: { url: `/mail/${INBOX}/compose/out-halfway` },
	parameters: {
		msw: {
			handlers: mailHandlers({
				...halfway,
				outbox: [
					{
						...outboxMessage({
							id: "halfway",
							accountId: WORK,
							to: "ada@acme.example",
							subject: `Fwd: ${LUNCH_SUBJECT}`,
							body: "All chapters.",
							status: "draft",
							ago: 0,
						}),
						htmlBody: "<p>All chapters.</p>",
						missingOriginalId: "msg-lunch",
					},
				],
			}),
		},
	},
	globals: { viewport: { value: "mobileNarrow", isRotated: false } },
	play: async () => {
		await writingSurface("All chapters.");
		await waitFor(
			() => expect(attachments()).toEqual(manyFiles.map(() => "attached")),
			{ timeout: 8000 },
		);
		const send = page().getByRole("button", { name: "Send" });
		await expect(send.getBoundingClientRect().bottom).toBeLessThanOrEqual(
			window.innerHeight,
		);
		const text = page()
			.getByTestId("compose-body-area")
			.getBoundingClientRect();
		await expect(text.height).toBeGreaterThan(120);
	},
};

export const ReplyWithNothingToQuote: Story = {
	tags: ["!dev"],
	args: { url: `${messageUrl("scans")}/reply` },
	play: async () => {
		const subject = await page().findByPlaceholderText("Subject");
		await waitFor(() => expect(subject).toHaveValue(`Re: ${SCANS_SUBJECT}`));
		const banner = await page().findByTestId("compose-quote-missing");
		await expect(banner).toBeVisible();
		await expect(
			page().getByRole("button", { name: "Send" }),
		).not.toHaveAttribute("title");
	},
};

export const PhoneSavedDraftClosesWithoutPrompt: Story = {
	tags: ["!dev"],
	globals: phone,
	args: { url: `/mail/${INBOX}/compose/out-plain` },
	play: async () => {
		const editor = await page().findByTestId("compose-body-plain");
		await waitFor(() => expect(editor).toHaveValue(PLAIN_DRAFT));
		await userEvent.clear(editor);
		await userEvent.type(editor, "Saved as the sheet closes.");
		await userEvent.keyboard("{Escape}");
		await waitFor(() =>
			expect(page().queryByTestId("compose-body-plain")).toBeNull(),
		);
		await expect(page().queryByText("Discard draft?")).toBeNull();
	},
};

export const UploadRefused: Story = {
	tags: ["!dev"],
	args: { url: `/mail/${INBOX}/compose/out-plain` },
	parameters: {
		msw: {
			handlers: [
				http.post("/api/outbox/:outboxMessageId/attachments", ({ params }) =>
					HttpResponse.json({
						outboxAttachmentId: "attachment-1",
						outboxMessageId: params.outboxMessageId,
						filename: "note.txt",
						contentType: "text/plain",
						sizeBytes: 4,
						contentId: "file-1",
						uploadUrl: new URL("/story-upload", window.location.origin).href,
						uploadExpiresAt: Math.floor(Date.now() / 1000) + 900,
					}),
				),
				http.put("/story-upload", () =>
					HttpResponse.json(
						{ message: "The upload size does not match the reserved size." },
						{ status: 400 },
					),
				),
				...mailHandlers(composeWorld()),
			],
		},
	},
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		const editor = await canvas.findByTestId("compose-body-plain");
		await waitFor(() => expect(editor).toHaveValue(PLAIN_DRAFT));
		await canvas.findByRole("button", { name: "Attach files" });
		await userEvent.upload(
			canvas.getByTestId("compose-attach-input"),
			new File(["note"], "note.txt", { type: "text/plain" }),
		);
		await expect(
			await canvas.findByText(
				/The upload size does not match the reserved size/,
			),
		).toBeVisible();
	},
};

let uploadMints = 0;
let uploadRenewals = 0;
let uploadedBytes = "";
const renewedUpload = () => ({
	outboxAttachmentId: "attachment-1",
	outboxMessageId: "out-plain",
	filename: "note.txt",
	contentType: "text/plain",
	sizeBytes: 4,
	contentId: "file-1",
	uploadUrl: new URL("/story-upload-renewed", window.location.origin).href,
	uploadExpiresAt: Math.floor(Date.now() / 1000) + 900,
});

export const ExpiredUploadRenews: Story = {
	tags: ["!dev"],
	args: { url: `/mail/${INBOX}/compose/out-plain` },
	beforeEach: () => {
		uploadMints = 0;
		uploadRenewals = 0;
		uploadedBytes = "";
	},
	parameters: {
		msw: {
			handlers: [
				http.post("/api/outbox/:outboxMessageId/attachments", () => {
					uploadMints += 1;
					return HttpResponse.json({
						...renewedUpload(),
						uploadUrl: new URL("/story-upload-expired", window.location.origin)
							.href,
					});
				}),
				http.put(
					"/story-upload-expired",
					() =>
						new HttpResponse("Upload URL is no longer usable", { status: 403 }),
				),
				http.post(
					"/api/outbox/out-plain/attachments/attachment-1/renew",
					() => {
						uploadRenewals += 1;
						return HttpResponse.json(renewedUpload());
					},
				),
				http.put("/story-upload-renewed", async ({ request }) => {
					uploadedBytes = await request.text();
					return new HttpResponse(null, { status: 204 });
				}),
				http.post(
					"/api/outbox/out-plain/attachments/attachment-1/complete",
					() =>
						HttpResponse.json({
							...renewedUpload(),
							state: "Stored",
							contentUrl: new URL(
								"/story-upload-content",
								window.location.origin,
							).href,
						}),
				),
				...mailHandlers(composeWorld()),
			],
		},
	},
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		await waitFor(() =>
			expect(canvas.getByTestId("compose-body-plain")).toHaveValue(PLAIN_DRAFT),
		);
		await userEvent.upload(
			canvas.getByTestId("compose-attach-input"),
			new File(["note"], "note.txt", { type: "text/plain" }),
		);
		await waitFor(() =>
			expect(canvas.getByTestId("compose-attachment")).toHaveAttribute(
				"data-state",
				"attached",
			),
		);
		await expect(uploadMints).toBe(1);
		await expect(uploadRenewals).toBe(1);
		await expect(uploadedBytes).toBe("note");
		await expect(canvas.queryByTestId("compose-attachment-error")).toBeNull();
	},
};
