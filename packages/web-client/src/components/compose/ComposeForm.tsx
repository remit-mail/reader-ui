import {
	configOperationsGetConfigOptions,
	messageOperationsDescribeMessageOptions,
	outboxDetailOperationsDeleteOutboxMessageMutation,
	outboxDetailOperationsGetOutboxMessageOptions,
	outboxDetailOperationsSendOutboxMessageMutation,
} from "@remit/api-http-client/@tanstack/react-query.gen.ts";
import type {
	RemitImapAccountResponse,
	RemitImapDescribeMessageResponse,
	RemitImapEnvelopeAddressResponse,
	RemitImapOutboxMessageResponse,
} from "@remit/api-http-client/types.gen.ts";
import {
	forwardSubject,
	replyAllCopies,
	replyRecipients,
	replySubject,
	replyThread,
} from "@remit/data-ports/reply-envelope";
import { textToHtml } from "@remit/data-ports/text-html";
import {
	Alert,
	AlertDescription,
	Button,
	ComposeActionBar,
	ComposeAttachments,
	ComposeFormShell,
	ComposeHeader,
	ComposeLeftBehindAlert,
	ComposeMayMissFilesAlert,
	ComposeNotSavedRow,
	ComposeOtherTextAlert,
	ComposeQuoteMissingAlert,
	type ComposeQuoteMode,
	ComposeRefusedFiles,
	type ComposeSaveState,
	type ComposeSendState,
	type ComposeShellLayout,
	ComposeSmtpAlert,
	ComposeSubjectField,
	ConfirmPrompt,
	composeHeaderSummary,
	composeQuoteMissingMessage,
	defaultComposeLanguages,
	modeOfDraft,
	QuotedText,
	type RichTextValue,
	Skeleton,
	SMTP_MISSING_MESSAGE,
	unwrapLanguage,
} from "@remit/ui";
import { TriangleAlert } from "@remit/ui/icons";
import type {
	ComposeBodyMode,
	ComposeInsertion,
	ComposeLanguageState,
} from "@remit/ui/rich-text";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { ReactNode, RefObject } from "react";
import {
	lazy,
	Suspense,
	useCallback,
	useEffect,
	useMemo,
	useRef,
	useState,
} from "react";
import {
	type DraftForAttachment,
	useComposeAttachments,
} from "../../hooks/useComposeAttachments";
import { useDropNotices } from "../../hooks/useDropNotices";
import { useInlineImages } from "../../hooks/useInlineImages";
import { useMessageBodyContent } from "../../hooks/useMessageBodyContent";
import {
	dropDraftFromOutboxList,
	putInOutboxList,
} from "../../hooks/useOutboxList";
import {
	type DraftData,
	dropUnsavedEdits,
	findMail,
	hasUnsavedEdits,
	isAddressAt,
	isChangedElsewhere,
	isDraftGone,
	isThatMail,
	isWhatWasSent,
	keepOtherTextsFor,
	markMayBeSent,
	type NewMessagePlace,
	noticesAbout,
	type SavedDraft,
	takeOtherTexts,
	takeRemitText,
	takeUnsavedEdits,
	useSaveDraft,
	waitsForSession,
} from "../../hooks/useSaveDraft";
import { useSignature } from "../../hooks/useSignature.js";
import { editsIn, textIdOf } from "../../lib/draft-text";
import {
	getErrorStatus,
	isNotFound,
	mayHaveHappened,
	plainReason,
} from "../../lib/error-classifier";
import type { ComposeSeed } from "../../lib/mail-search";
import {
	type OpenDraft,
	settledDraftId,
	updateOpenDraft,
} from "../../lib/open-draft";
import { isOutboxListRow, remitHasMail } from "../../lib/outbox-status";
import { checkSession } from "../../lib/session";
import { useConfigureAccountSmtp, useOpenOutboxDraft } from "../../routing";
import { accountIsMissingSmtp } from "../settings/account-form-helpers.js";
import { useErrorBanners } from "../ui/error-banner-context";
import { formatErrorDetail, type PushErrorInput } from "../ui/error-banners.js";
import type {
	AddressEntry,
	ComposeAddressFieldHandle,
	ParsedAddressInput,
} from "./AddressField";
import { AddressField } from "./AddressField";
import { composeSpellcheck } from "./compose-spellcheck.js";
import {
	closeUnsavedDetail,
	DISCARD_UNSAVED_QUESTION,
	draftGoneMessage,
	goneDetail,
	goneTitle,
	KEEP_AS_NEW_DRAFT,
	leftDraftGoneDetail,
	leftSaveFailedDetail,
	leftSendFailedDetail,
	leftSendGoneDetail,
	OTHER_IS_IN_DRAFTS,
	openFromDrafts,
	quotedSubject,
	reportedDetail,
	SENT_WITHOUT_LAST_CHANGES,
	saveFailedDetail,
	sendFailedDetail,
	sentWithoutDetail,
} from "./draft-failure-copy.js";
import {
	forwardedFiles,
	isForwardText,
	picturesLeftBehind,
} from "./left-behind.js";
import { mailSyncOffReason } from "./mail-sync-off-refusal.js";
import {
	outgoingBody,
	type QuotedOriginal,
	quoteFits,
	quoteOriginal,
} from "./quoted-message.js";
import { RecipientEdits, type RecipientField } from "./recipient-edits";

const LazyComposeBody = lazy(() =>
	import("@remit/ui/rich-text").then((m) => ({ default: m.ComposeBody })),
);

import { useHoldUpdates } from "../../hooks/useHoldUpdates";
import { useLayoutTier } from "../../hooks/useLayoutTier";
import { useIsDesktop } from "../../hooks/useMediaQuery.js";
import { useVisualViewport } from "../../hooks/useVisualViewport.js";
import type { ComposeMode } from "./ComposeProvider";
import { FromSelector } from "./FromSelector";

/**
 * Whether the surface may close: `false` asks first, and so does a save that
 * failed, with the reason. `undefined` when another message is open by then.
 */
export type CloseAnswer = boolean | { saveFailed: string } | undefined;

interface ComposeFormProps {
	mode: ComposeMode;
	account?: RemitImapAccountResponse;
	sourceMessage?: RemitImapDescribeMessageResponse;
	/** Which message that is, known before it has arrived. */
	sourceMessageId?: string;
	/**
	 * The draft this composer writes to. Absent until there is one, and owned by
	 * whoever mounted the form — the address for the compose route, the inline
	 * composer's own state for a reply. A composer that read it from somewhere
	 * shared would open on the last draft any other composer touched.
	 */
	outboxMessageId?: string;
	seed?: ComposeSeed;
	insertion?: ComposeInsertion;
	/**
	 * The id the draft got, for the owner to record: from the first autosave, or
	 * from a change of From, which gives a saved draft another one. Without an id the
	 * text of a draft that is gone starts again as a new one.
	 */
	onDraftCreated: (outboxMessageId: string | undefined) => void;
	onClose: () => void;
	closeRequestRef?: { current: (() => Promise<CloseAnswer>) | null };
	/** Throws away what was typed since the last save, before the surface closes. */
	dropEditsRef?: { current: (() => void) | null };
	/**
	 * How the surface takes its height. A window in its own pane fills that
	 * pane; one opened as a block of the conversation grows with what is written
	 * in it and leaves the pane the only scroller.
	 */
	layout?: ComposeShellLayout;
}

const buildInitialHtml = (signaturePlainText: string): string => {
	if (!signaturePlainText) return "";
	return `<p></p><p>-- </p>${textToHtml(signaturePlainText)}`;
};

/**
 * The document a new message opens on. One definition, because a form that
 * starts a second message without remounting has to open on the same thing the
 * first one did.
 */
const freshDocument = (
	signaturePlainText: string,
	seed?: ComposeSeed,
): { html: string; text: string } => {
	if (!seed) {
		return {
			html: buildInitialHtml(signaturePlainText),
			text: signaturePlainText,
		};
	}
	return {
		html: `${textToHtml(seed.body)}${buildInitialHtml(signaturePlainText)}`,
		text: [seed.body, signaturePlainText].filter(Boolean).join("\n\n"),
	};
};

const toAddressEntry = ({
	normalizedEmail,
	displayName,
}: RemitImapEnvelopeAddressResponse): AddressEntry => ({
	email: normalizedEmail,
	displayName,
});

type SendReadiness =
	| { status: "sending" }
	| { status: "blocked"; reason: string }
	| { status: "ready"; accountId: string };

/** The three recipient lists a send goes out with. */
interface Recipients {
	to: AddressEntry[];
	cc: AddressEntry[];
	bcc: AddressEntry[];
}

/** The fields a send takes its recipients from, in the order they are read. */
interface AddressFieldHandles {
	to: RefObject<ComposeAddressFieldHandle | null>;
	cc: RefObject<ComposeAddressFieldHandle | null>;
	bcc: RefObject<ComposeAddressFieldHandle | null>;
}

/**
 * Naming To, not "a recipient". Sending goes through the draft, and a draft is
 * created against `CreateOutboxMessageInput`, whose `@minItems(1)` is on
 * `toAddresses` alone — so a message addressed only in Cc has a recipient and
 * still cannot be sent from here, and being told to add one it can already see
 * leaves it with nothing to do. The server's own send guard counts Cc and Bcc,
 * because a Bcc-only envelope is real mail; it is answering whether the message
 * has anywhere to go, which is not the question this one asks.
 */
const NO_TO_ADDRESS_MESSAGE = "Add a To address before sending.";

/**
 * Send waits for the message being quoted. Pressed before it lands, the send
 * would go out carrying the answer and nothing of what it answers — the defect
 * this refusal exists to make impossible rather than merely unlikely (#845.5).
 */
const QUOTE_LOADING_MESSAGE = "Loading the message you're quoting.";

const NOT_SAVED: ComposeSaveState = {
	status: "unsaved",
	reason: "Not saved",
};

const CHANGED_ELSEWHERE_MESSAGE =
	"This draft was changed somewhere else. Look at the other text, then use it or keep yours.";

/**
 * Why From can't be the account that was chosen. The server's own sentence goes
 * out only where it knows more than the draft shows.
 */
const fromRefusedMessage = ({ draft, refusal }: SavedDraft): string => {
	if (draft.lastError) {
		return `You already tried to send this message from ${draft.fromAddress}, so it can only go out from that account. Choose it in From again. To use another account, copy your text into a new message.`;
	}
	if (getErrorStatus(refusal) === 409) {
		const reason = formatErrorDetail(refusal);
		if (reason) return reason;
	}
	if (refusal !== undefined) {
		return "The account you chose in From is no longer here. Choose another one.";
	}
	return `This server can't change From on a saved draft yet. Choose ${draft.fromAddress} in From again, or start a new message.`;
};

/**
 * The quoted original could not be fetched. A forward without it is an empty
 * message and a reply without it drops the thread, so the composer says so
 * where the message is being written instead of sending a message the user
 * believes carries the original.
 */
const QUOTE_FAILED_MESSAGE =
	"The message you're quoting couldn't be loaded, so it won't be included.";

const FORWARD_FAILED_MESSAGE =
	"The message you're forwarding couldn't be loaded. Its text won't be included, and no file that isn't in the list below.";

/**
 * The script that writes the quote did not load. The browser keeps that failure
 * until the page reloads, and a saved reply reopens without the quote, so only a
 * new one on a new page has it.
 */
const quoteNeedsReloadMessage = (mode: ComposeQuoteMode): string =>
	`${QUOTE_FAILED_MESSAGE} To include it, copy your text, reload the page and start a new ${mode}.`;

/** A field holding text that is not an address, and which field it is. */
interface UnparsedField {
	label: string;
	text: string;
}

/**
 * Text a recipient field could not read as an address stops the send and is
 * quoted back. It is on screen and it was meant for somebody, so sending
 * without it would deliver a message to fewer people than it was addressed to,
 * and the composer closing on the send would take the text with it.
 */
const unparsedRefusal = ({ label, text }: UnparsedField): string =>
	`${label} holds "${text}", which is not an address.`;

const firstUnparsed = (
	fields: readonly UnparsedField[],
): UnparsedField | undefined =>
	fields.find((field) => field.text.trim() !== "");

const EMPTY_PENDING: ParsedAddressInput = { entries: [], unparsed: "" };

const isFormEmpty = (
	toAddresses: AddressEntry[],
	ccAddresses: AddressEntry[],
	bccAddresses: AddressEntry[],
	subject: string,
	body: RichTextValue,
): boolean =>
	toAddresses.length === 0 &&
	ccAddresses.length === 0 &&
	bccAddresses.length === 0 &&
	subject.trim() === "" &&
	body.text.trim() === "";

// ---------------------------------------------------------------------------
// WiredComposeHeader — the shared header, with the app's fields in its slots
// ---------------------------------------------------------------------------

interface WiredComposeHeaderProps {
	/** The account a reply goes out from. Its fields are filled in already. */
	replyFrom?: { email?: string };
	isLoading: boolean;
	documentGeneration: number;
	selectedAccountId?: string;
	onAccountChange: (account: RemitImapAccountResponse) => void;
	toAddresses: AddressEntry[];
	setToAddresses: (v: AddressEntry[]) => void;
	ccAddresses: AddressEntry[];
	setCcAddresses: (v: AddressEntry[]) => void;
	bccAddresses: AddressEntry[];
	setBccAddresses: (v: AddressEntry[]) => void;
	showCc: boolean;
	setShowCc: (v: boolean) => void;
	showBcc: boolean;
	setShowBcc: (v: boolean) => void;
	subject: string;
	setSubject: (v: string) => void;
	fieldHandles: AddressFieldHandles;
	onToPendingChange: (pending: ParsedAddressInput) => void;
	/** Takes the place of the summary while the header is folded. */
	notice?: ReactNode;
}

const WiredComposeHeader = ({
	replyFrom,
	isLoading,
	documentGeneration,
	selectedAccountId,
	onAccountChange,
	toAddresses,
	setToAddresses,
	ccAddresses,
	setCcAddresses,
	bccAddresses,
	setBccAddresses,
	showCc,
	setShowCc,
	showBcc,
	setShowBcc,
	subject,
	setSubject,
	fieldHandles,
	onToPendingChange,
	notice,
}: WiredComposeHeaderProps) => {
	const tier = useLayoutTier();
	const { isKeyboardOpen } = useVisualViewport();
	const startsFolded = tier === "phone" && replyFrom !== undefined;
	const writes = tier !== "desktop" && isKeyboardOpen;
	// What the user asked to see belongs to the document being written, not to
	// the keyboard. Tying it to the keyboard collapsed the rows again the moment
	// one came back up — over the recipient field being typed into, which took
	// the keyboard down with it and started the cycle over.
	const [expandedFor, setExpandedFor] = useState<number | undefined>(undefined);
	const expanded = expandedFor === documentGeneration;
	const [focusWithin, setFocusWithin] = useState(false);
	const collapsed = (startsFolded || writes) && !expanded && !focusWithin;
	if (collapsed && writes && notice) return notice;

	return (
		<div
			className="contents"
			inert={isLoading}
			onFocusCapture={() => setFocusWithin(true)}
			onBlurCapture={(event) => {
				if (event.currentTarget.contains(event.relatedTarget)) return;
				setFocusWithin(false);
			}}
		>
			<ComposeHeader
				collapsed={collapsed}
				onExpand={() => setExpandedFor(documentGeneration)}
				summary={composeHeaderSummary({
					to: toAddresses,
					cc: ccAddresses,
					bcc: bccAddresses,
					subject: startsFolded ? "" : subject,
				})}
				summaryFrom={startsFolded ? replyFrom.email : undefined}
				from={
					<FromSelector
						selectedAccountId={selectedAccountId}
						onSelect={onAccountChange}
					/>
				}
				to={
					<AddressField
						label="To"
						addresses={toAddresses}
						onChange={setToAddresses}
						placeholder="Recipients"
						onPendingChange={onToPendingChange}
						ref={fieldHandles.to}
					/>
				}
				cc={
					showCc ? (
						<AddressField
							label="Cc"
							addresses={ccAddresses}
							onChange={setCcAddresses}
							ref={fieldHandles.cc}
						/>
					) : undefined
				}
				bcc={
					showBcc ? (
						<AddressField
							label="Bcc"
							addresses={bccAddresses}
							onChange={setBccAddresses}
							ref={fieldHandles.bcc}
						/>
					) : undefined
				}
				subject={<ComposeSubjectField value={subject} onChange={setSubject} />}
				onShowCc={() => setShowCc(true)}
				onShowBcc={() => setShowBcc(true)}
			/>
		</div>
	);
};

export const ComposeForm = ({
	mode,
	account,
	sourceMessage,
	sourceMessageId,
	outboxMessageId,
	seed,
	insertion,
	onDraftCreated,
	onClose,
	closeRequestRef,
	dropEditsRef,
	layout = "fill",
}: ComposeFormProps) => {
	// Keep the whole composition session stable, including debounced autosaves.
	useHoldUpdates();
	const { pushError, dismissError } = useErrorBanners();
	const configureSmtp = useConfigureAccountSmtp();
	const isDesktop = useIsDesktop();
	const isPhone = useLayoutTier() === "phone";
	const [formattingIsOpen, setFormattingIsOpen] = useState(false);

	const [toAddresses, setToAddresses] = useState<AddressEntry[]>([]);
	const [ccAddresses, setCcAddresses] = useState<AddressEntry[]>([]);
	const [bccAddresses, setBccAddresses] = useState<AddressEntry[]>([]);
	/**
	 * What To is holding but has not committed. A press on Send takes it, so the
	 * refusal for having no recipient must not stand while an address is on
	 * screen — the button's own reason comes from this state, before the press.
	 */
	const [pendingTo, setPendingTo] = useState<ParsedAddressInput>(EMPTY_PENDING);
	const toFieldRef = useRef<ComposeAddressFieldHandle>(null);
	const ccFieldRef = useRef<ComposeAddressFieldHandle>(null);
	const bccFieldRef = useRef<ComposeAddressFieldHandle>(null);
	const fieldHandles = useMemo<AddressFieldHandles>(
		() => ({ to: toFieldRef, cc: ccFieldRef, bcc: bccFieldRef }),
		[],
	);
	/** A new document leaves nothing typed behind in a field that did not remount. */
	const clearPendingFields = useCallback(() => {
		toFieldRef.current?.clearPending();
		ccFieldRef.current?.clearPending();
		bccFieldRef.current?.clearPending();
	}, []);
	const [subject, setSubject] = useState("");
	const [showCc, setShowCc] = useState(false);
	const [showBcc, setShowBcc] = useState(false);
	const [selectedAccountId, setSelectedAccountId] = useState(
		account?.accountId,
	);
	/** The account in From that the server refused for this draft. */
	const [refusedAccountId, setRefusedAccountId] = useState<string>();
	const refusalBannerRef = useRef<string>(undefined);
	/** Another choice in From and another Send both make the last refusal old. */
	const dismissRefusal = useCallback(() => {
		if (refusalBannerRef.current) dismissError(refusalBannerRef.current);
	}, [dismissError]);
	const dropNotices = useDropNotices();
	const notify = useCallback(
		(draft: OpenDraft, step: "save" | "send", input: PushErrorInput) => {
			dropNotices(draft, step);
			noticesAbout(draft)[step] = pushError(input);
		},
		[dropNotices, pushError],
	);
	const [draftLoaded, setDraftLoaded] = useState(false);
	/**
	 * What a person could change in the server's copy of this document, so a draft
	 * that is only being looked at writes nothing.
	 *
	 * Opening one runs the autosave effect on the render that fills the fields
	 * from the read, and that write is no longer free: an edit returns a settled
	 * failure to `draft` (#933), so opening a Failed message and pressing Escape
	 * would take it out of the Outbox with the reader having changed nothing. The
	 * first run after a load records what was loaded; only content that differs
	 * from it is an edit.
	 */
	const loadedContentRef = useRef<string | undefined>(undefined);
	const captureLoadedContentRef = useRef(false);
	// A loaded rich draft comes back from the editor in the editor's own markup,
	// with the draft's language. That first report is not an edit, so it becomes
	// what an edit is measured against, unless something was already changed. A
	// plain draft has no such report: its first change is the reader typing.
	const awaitsEditorReportRef = useRef(false);
	const editorReportRef = useRef<RichTextValue | undefined>(undefined);
	/** The document that was opened, in the editor's own words. */
	const openedTextRef = useRef<{ generation: number; text: string }>(undefined);
	/** The fields were filled with text that remit didn't have, and still doesn't. */
	const filledUnsavedRef = useRef(false);
	const smtpConfigureRef = useRef<HTMLButtonElement>(null);
	const otherTextRef = useRef<HTMLButtonElement>(null);
	const leaveOutRef = useRef<HTMLButtonElement>(null);
	/**
	 * Whether the document on screen already carries the quoted original. True of
	 * exactly one thing: a draft read back from the server, which was saved with
	 * the quote in its body, unless it says that its original is missing. Held as
	 * state because the quote is assembled during render.
	 */
	const [documentHoldsQuote, setDocumentHoldsQuote] = useState(
		outboxMessageId !== undefined,
	);
	/** The original that the draft was missing when it was read. */
	const [savedMissingId, setSavedMissingId] = useState<string | null>();
	/** The mail that a draft from Drafts answers, for a new draft of its text. */
	const [savedThread, setSavedThread] =
		useState<Pick<DraftData, "inReplyTo" | "references">>();
	/**
	 * A finished forward from Drafts without any file. One that was saved before
	 * files came along looks the same as one whose original had none.
	 */
	const [mayMissFiles, setMayMissFiles] = useState(false);
	/**
	 * The mode the fields on screen were last written for, so the original fills
	 * them once per answer however often it loads. A draft that is resumed holds
	 * what its reader saved and must not be overwritten when it mounts — but a
	 * switch of mode over the same message asks for different recipients, which
	 * is how Reply All reaches the Cc field (#796).
	 *
	 * Taken at mount rather than on the first run that has a source: the source
	 * is fetched fresh after a reload, so a reader who presses Reply All before
	 * it lands would otherwise have that press recorded as the mode the draft
	 * opened under, and Reply All would stay dead.
	 */
	const seededModeRef = useRef<ComposeMode | undefined>(
		outboxMessageId !== undefined ? mode : undefined,
	);
	/**
	 * What the reader changed since they asked for this answer. An original that
	 * lands later fills the fields around it.
	 */
	const [recipientEdits] = useState(() => new RecipientEdits());
	const subjectEditedRef = useRef(false);
	/** The Cc entries that came from the original rather than from the reader. */
	const seededCcRef = useRef<AddressEntry[]>([]);
	// Read where a mode change must not itself be the trigger.
	const modeRef = useRef(mode);
	modeRef.current = mode;
	const askedModeRef = useRef(mode);

	// Another answer is asked for, so what was changed or half typed belongs to
	// the one being left behind. Without this the blur timer commits the typed
	// text into the new one 150 ms later.
	useEffect(() => {
		if (askedModeRef.current === mode) return;
		askedModeRef.current = mode;
		recipientEdits.clear();
		subjectEditedRef.current = false;
		clearPendingFields();
	}, [mode, clearPendingFields, recipientEdits]);

	// A reply learns which account the message reached only once the mailbox it
	// was delivered to resolves, which lands after the first render. A saved draft
	// or the reader may have named one by then.
	useEffect(() => {
		const accountId = account?.accountId;
		if (accountId) setSelectedAccountId((current) => current ?? accountId);
	}, [account?.accountId]);

	const { signature } = useSignature(selectedAccountId);
	// Read when a new message starts, never depended on: a signature arriving is
	// not a reason to reopen the document somebody is typing in.
	const signatureRef = useRef(signature.plainText);
	signatureRef.current = signature.plainText;
	const seedRef = useRef(seed);
	seedRef.current = seed;
	// The editor reads its document once, so this is the document it opens on,
	// not the live value, and it is remounted when the generation changes. Only
	// loading a different document bumps that — remounting mid-compose would take
	// the caret, the focus and the undo history with it.
	const [documentGeneration, setDocumentGeneration] = useState(0);
	// Ahead of the render: the editor of the document before can still report, and
	// that is not the text of this one.
	const latestGenerationRef = useRef(0);
	const [initialHtml, setInitialHtml] = useState(
		() => freshDocument(signature.plainText, seed).html,
	);
	const [initialText, setInitialText] = useState(
		() => freshDocument(signature.plainText, seed).text,
	);
	const [bodyMode, setBodyMode] = useState<ComposeBodyMode>("rich");
	// What the body is tagged with on the way out. The composer owns the value —
	// it is the surface that has the text detection reads — and reports it here,
	// because this is where a draft is written and where a send is assembled.
	const [{ language: composeLanguage, source: languageSource }, setLanguage] =
		useState<ComposeLanguageState>({ language: "en", source: "account" });
	const [draftLanguage, setDraftLanguage] = useState<string | undefined>();
	/** A language that the app guessed is no edit, so it doesn't count as one. */
	const editedLanguage =
		languageSource === "manual" ? composeLanguage : (draftLanguage ?? "");
	const [body, setBody] = useState<RichTextValue>(() => ({
		...freshDocument(signature.plainText, seed),
		formatting: [],
	}));
	const [insertedVersion, setInsertedVersion] = useState(
		() => insertion?.version ?? 0,
	);
	const pendingInsertion =
		insertion &&
		insertion.version > insertedVersion &&
		(outboxMessageId === undefined || draftLoaded)
			? insertion
			: undefined;

	// Read again each time it is opened: the copy in the browser can be older than
	// what another device saved since.
	const {
		data: draftData,
		error: draftError,
		isFetching: draftIsBeingRead,
	} = useQuery({
		...outboxDetailOperationsGetOutboxMessageOptions({
			path: { outboxMessageId: outboxMessageId ?? "" },
		}),
		enabled: !!outboxMessageId && !draftLoaded,
		staleTime: 0,
		networkMode: "always",
		retry: (failureCount, error) => !isNotFound(error) && failureCount < 1,
	});

	// Unacknowledged edits are kept under the same draft and tenant across renewal.
	const [draftPartitionKey, setDraftPartitionKey] = useState<string | null>();
	useEffect(() => {
		void checkSession().then(
			(session) => {
				// Also when this composer is closed by now.
				if (session) keepOtherTextsFor(session.partitionKey);
				setDraftPartitionKey(session?.partitionKey ?? null);
			},
			() => setDraftPartitionKey(null),
		);
	}, []);

	// The draft this session just saved holds what is already on screen, so there
	// is nothing to read back — and reading it back would replace the document
	// under the caret with the server's copy of it.
	const adoptSavedDraft = useCallback(
		(savedId: string) => {
			setDraftLoaded(true);
			onDraftCreated(savedId);
		},
		[onDraftCreated],
	);

	const reportRefusal = useCallback(
		(title: string, saved: SavedDraft) => {
			// Another draft can be open by now, so it says which one this is about.
			refusalBannerRef.current = pushError({
				title,
				detail: `${quotedSubject(saved.draft.subject)} is still in Drafts. ${fromRefusedMessage(saved)}`,
				reportDetail: "The draft can't go out from the chosen account.",
			});
		},
		[pushError],
	);

	const handleDraftSaved = (saved: SavedDraft, savedDraft: OpenDraft) => {
		dropNotices(savedDraft, "save");
		if (savedDraft !== openDraft) return;
		filledUnsavedRef.current = false;
		const { draft, chosenAccountId } = saved;
		refreshAttachmentLinks(draft.attachments);
		if (draft.accountId === chosenAccountId) return;
		setRefusedAccountId(chosenAccountId);
		// Send reports its own: this can be an older save, of a choice changed since.
		if (!openDraft.isBeingSent) reportRefusal("Couldn't change From", saved);
	};

	const answeredId = sourceMessageId ?? sourceMessage?.message.messageId;
	const place = useMemo<NewMessagePlace>(
		() => ({
			name: mode === "new" ? "compose" : `${answeredId}/${mode}`,
			seed: seed?.body,
		}),
		[mode, answeredId, seed?.body],
	);
	// Read where another place must not itself be the trigger: Reply All keeps
	// what is on screen.
	const placeRef = useRef(place);
	placeRef.current = place;
	const outboxMessageIdRef = useRef(outboxMessageId);
	outboxMessageIdRef.current = outboxMessageId;

	const handleSaveFailed = (
		error: unknown,
		draft: OpenDraft,
		{ subject }: DraftData,
	) => {
		if (draft.shownIn === 0) reportLeftSaveFailure(error, draft, subject);
		// The composer says itself that the draft is gone, or has newer text, and
		// the question from Discard that it isn't saved.
		else if (
			!isDraftGone(error) &&
			!isChangedElsewhere(error) &&
			asks !== "draft"
		)
			notify(draft, "save", {
				title: "Couldn't save draft",
				detail: saveFailedDetail(error),
				reportDetail: reportedDetail(error),
				error,
			});
	};

	const {
		saveState,
		saveDraft,
		saveImmediately,
		openDraft,
		isOpen,
		closeDraft,
		isSaved,
		isSending,
		wasSentElsewhere,
		draftIsGone,
		markDraftGone,
		startNewDraft,
		keepEdits,
		cancelScheduledSave,
		newer,
		others,
		setOtherTexts,
		keepAsNewMessage,
		keepAsNewDraft,
	} = useSaveDraft({
		partitionKey: draftPartitionKey,
		outboxMessageId,
		place,
		onDraftCreated: adoptSavedDraft,
		onIdFound: onDraftCreated,
		onDraftSaved: handleDraftSaved,
		onSaveFailed: handleSaveFailed,
	});
	/**
	 * The draft the fields on screen belong to. It trails `openDraft` for one
	 * commit whenever another one is opened, and autosave has to sit that commit
	 * out — the fields still hold the message that has just been left.
	 */
	const [fieldsDraft, setFieldsDraft] = useState(openDraft);
	const attachmentsLoadedForRef = useRef<string | undefined>(undefined);

	// The document this form is on changed under it, so it starts again: another
	// draft, or no draft at all. Without this the previous one's fields stay on
	// screen and the new one never loads, because `draftLoaded` is still true
	// from the session before (#536).
	//
	// "No draft at all" is Compose pressed while already composing — the address
	// drops the draft segment and the same route stays matched, so nothing
	// remounts the form. Leaving it alone there showed the old message under an
	// address that said new one, and the next autosave took the create branch
	// and wrote a second draft holding the first one's content.
	//
	// The one change that is not a different document is a save giving this one
	// its id. That is this session's own content coming back, and blanking the
	// form there would throw away what is being typed.
	useEffect(() => {
		if (fieldsDraft === openDraft) return;
		setDocumentHoldsQuote(outboxMessageId !== undefined);
		setSavedMissingId(undefined);
		setSavedThread(undefined);
		setMayMissFiles(false);
		seededModeRef.current =
			outboxMessageId !== undefined ? modeRef.current : undefined;
		recipientEdits.clear();
		subjectEditedRef.current = false;
		// A draft brings its own body along in a moment; a new message opens on
		// the signature, the same document a fresh mount would have started on.
		const opening = outboxMessageId
			? { html: "", text: "" }
			: freshDocument(signatureRef.current, seedRef.current);
		setToAddresses([]);
		setCcAddresses([]);
		setBccAddresses([]);
		clearPendingFields();
		setSubject("");
		setShowCc(false);
		setShowBcc(false);
		setInitialHtml(opening.html);
		setInitialText(opening.text);
		setBodyMode("rich");
		setDraftLanguage(undefined);
		setBody({ ...opening, formatting: [] });
		latestGenerationRef.current += 1;
		setDocumentGeneration(latestGenerationRef.current);
		setDraftLoaded(false);
		loadedContentRef.current = undefined;
		captureLoadedContentRef.current = false;
		awaitsEditorReportRef.current = false;
		filledUnsavedRef.current = false;
		setRefusedAccountId(undefined);
		attachmentsLoadedForRef.current = undefined;
		setFieldsDraft(openDraft);
	}, [
		outboxMessageId,
		fieldsDraft,
		openDraft,
		clearPendingFields,
		recipientEdits,
	]);

	/**
	 * The draft replaces what is in the fields when it arrives, so until then they
	 * take no text. That goes on when it can't be read: what is typed then would
	 * never be saved.
	 */
	const isLoading = outboxMessageId !== undefined && !draftLoaded;

	/** Puts a text in the fields. One that is not saved yet is written by autosave. */
	const fillFields = useCallback((edits: DraftData, isSaved: boolean) => {
		const asEntries = (emails: string[] = []): AddressEntry[] =>
			emails.map((email) => ({ email, displayName: undefined }));
		setDocumentHoldsQuote(!edits.missingOriginalId);
		setSavedMissingId(edits.missingOriginalId);
		const { inReplyTo, references } = edits;
		setSavedThread(inReplyTo ? { inReplyTo, references } : undefined);
		setToAddresses(asEntries(edits.toAddresses));
		setCcAddresses(asEntries(edits.ccAddresses));
		setShowCc(!!edits.ccAddresses?.length);
		setBccAddresses(asEntries(edits.bccAddresses));
		setShowBcc(!!edits.bccAddresses?.length);
		setSubject(edits.subject ?? "");
		// A draft stores what would have been sent, so which surface it reopens in
		// is read off that rather than a field of its own. A rich draft comes back
		// from its HTML — reading its text into one paragraph, as this did, brought
		// a formatted message back flattened.
		// A rich draft carries its language in the `<div lang>` it was stored
		// under; the editor reopens on what is inside that, so a reopened draft
		// does not gain a second wrapper on its next autosave. A plain draft has
		// no HTML to have carried one, and comes back on the account default.
		const stored = unwrapLanguage(edits.htmlBody ?? "");
		const loadedText = edits.textBody ?? "";
		setBodyMode(modeOfDraft(edits.htmlBody));
		setDraftLanguage(stored.language ?? undefined);
		setInitialHtml(stored.html);
		setInitialText(loadedText);
		setBody({ html: stored.html, text: loadedText, formatting: [] });
		latestGenerationRef.current += 1;
		setDocumentGeneration(latestGenerationRef.current);
		if (edits.accountId) setSelectedAccountId(edits.accountId);
		loadedContentRef.current = undefined;
		captureLoadedContentRef.current = isSaved;
		filledUnsavedRef.current = !isSaved;
		awaitsEditorReportRef.current = modeOfDraft(edits.htmlBody) === "rich";
	}, []);

	/** The new message that has looked: what is kept from then on is its own. */
	const lookedForTextRef = useRef<OpenDraft>(undefined);
	useEffect(() => {
		if (draftLoaded) return;
		if (waitsForSession(draftPartitionKey, openDraft, placeRef.current)) return;
		if (outboxMessageId === undefined) {
			if (lookedForTextRef.current === openDraft) return;
			lookedForTextRef.current = openDraft;
		} else if (draftIsBeingRead || (!draftData && !draftIsGone && !draftError))
			return;
		takeOtherTexts(draftPartitionKey, openDraft);
		const keptEdits = takeUnsavedEdits(
			draftPartitionKey,
			openDraft,
			placeRef.current,
		);
		// It is on the screen, so nobody has to look for it.
		if (keptEdits && !openDraft.id) dropNotices(openDraft, "save", "send");
		// Kept edits were never acknowledged, so they win over the stored draft,
		// and the next autosave writes them. Over text from somewhere else they
		// don't: that is what the draft says now, and they are offered beside it.
		const isNewer =
			!!draftData &&
			!draftError &&
			!openDraft.known.includes(textIdOf(draftData));
		if (keptEdits && isNewer) {
			cancelScheduledSave(openDraft);
			setOtherTexts(openDraft, [
				...openDraft.others,
				{
					edits: keptEdits,
					isTypedHere: true,
					draftSubject: draftData.subject ?? "",
				},
			]);
			dropUnsavedEdits(openDraft);
		}
		if (isNewer) takeRemitText(openDraft, draftData);
		else if (draftData && !keptEdits) openDraft.known = [textIdOf(draftData)];
		const unsaved = isNewer ? undefined : keptEdits;
		const shown = unsaved ?? (draftData && editsIn(draftData));
		if (!shown) return;
		if (unsaved) seededModeRef.current = modeRef.current;
		openDraft.accountId ??= draftData?.accountId;
		openDraft.status ??= draftData?.status;
		setMayMissFiles(
			!draftData?.inReplyTo &&
				!draftData?.attachments.length &&
				isForwardText(shown.textBody ?? ""),
		);
		fillFields(shown, !unsaved);
		openDraft.isFilled = true;
		setDraftLoaded(true);
	}, [
		draftData,
		draftError,
		draftIsBeingRead,
		draftIsGone,
		draftLoaded,
		draftPartitionKey,
		openDraft,
		outboxMessageId,
		cancelScheduledSave,
		setOtherTexts,
		dropNotices,
		fillFields,
	]);

	useEffect(() => {
		// A draft the reader came back to holds what they saved, so mounting over
		// it seeds nothing — but a switch of mode over the same message asks for
		// a different answer, and rewrites the fields for it (#796).
		if (!sourceMessage || seededModeRef.current === mode) return;
		// Edits kept from before a session renewal are about to fill the fields.
		if (waitsForSession(draftPartitionKey, openDraft, placeRef.current)) return;
		seededModeRef.current = mode;

		if (mode === "reply" || mode === "reply-all") {
			const { envelope } = sourceMessage;
			const cc =
				mode === "reply-all"
					? replyAllCopies(envelope, account?.email).map(toAddressEntry)
					: [];
			seededCcRef.current = cc;
			setToAddresses(
				recipientEdits.fill(
					"to",
					replyRecipients(envelope).map(toAddressEntry),
				),
			);
			setCcAddresses(recipientEdits.fill("cc", cc));
			if (cc.length > 0) setShowCc(true);
			if (!subjectEditedRef.current) setSubject(replySubject(envelope.subject));
		}

		// A forward is addressed to nobody, so it writes the address fields the
		// way a reply writes them. Setting only the subject read as "keep what is
		// already there", which sent the forward to the person being answered
		// (#797).
		if (mode === "forward") {
			setToAddresses(recipientEdits.fill("to", []));
			setCcAddresses(recipientEdits.fill("cc", []));
			setBccAddresses(recipientEdits.fill("bcc", []));
			if (!subjectEditedRef.current)
				setSubject(forwardSubject(sourceMessage.envelope.subject));
		}
	}, [
		mode,
		sourceMessage,
		account?.email,
		draftPartitionKey,
		openDraft,
		recipientEdits,
	]);

	// The account resolves from the original's mailbox, so it can land after the
	// fields are filled. The reader then leaves their own Cc (#819), unless they
	// put themselves there.
	useEffect(() => {
		const myEmail = account?.email.toLowerCase();
		const isMe = (entry: AddressEntry) =>
			entry.email.toLowerCase() === myEmail &&
			seededCcRef.current.includes(entry);
		setCcAddresses((cc) =>
			cc.some(isMe) ? cc.filter((entry) => !isMe(entry)) : cc,
		);
	}, [account?.email]);

	// Quoted reply/forward content lives at the per-part `contentUrl` since
	// #224 PR 3 — fetch it via the same hook MessageBody uses.
	const isAnswering =
		mode === "reply" || mode === "reply-all" || mode === "forward";
	// Drafts opens a draft without its original, so a forward that still misses
	// one asks for it here.
	const askedOriginalId = (!isAnswering && savedMissingId) || undefined;
	const {
		data: askedOriginal,
		isError: askedOriginalFailed,
		refetch: refetchAskedOriginal,
	} = useQuery({
		...messageOperationsDescribeMessageOptions({
			path: { messageId: askedOriginalId ?? "" },
		}),
		enabled: askedOriginalId !== undefined,
	});
	const isQuoting = isAnswering || askedOriginalId !== undefined;
	const original = askedOriginalId ? askedOriginal : sourceMessage;
	const {
		data: sourceBody,
		isLoading: sourceBodyIsLoading,
		isError: bodyFailed,
		isEmpty: sourceBodyIsEmpty,
		hasNoRenderablePart: sourceHasNoQuotableBody,
		refetch: refetchSourceBody,
	} = useMessageBodyContent({
		messageId: original?.message.messageId,
		bodyParts: original?.bodyParts,
		enabled: isQuoting && !!original,
	});
	const sourceBodyFailed = bodyFailed || (askedOriginalFailed && !original);

	// Of the drafts that open as a new message, only a forward asks for an original.
	const quoteMode: ComposeQuoteMode =
		mode === "reply" || mode === "reply-all" ? "reply" : "forward";

	/**
	 * The rules bring an HTML parser that only a quote needs, so they load beside
	 * the original instead of with the composer. A script that fails to load can
	 * come back as `undefined`, which React Query reports as an error.
	 */
	const isForwarding = isQuoting && quoteMode === "forward";
	const filesToBring = useMemo(
		() =>
			isForwarding && !documentHoldsQuote && original
				? forwardedFiles(original.bodyParts)
				: [],
		[isForwarding, documentHoldsQuote, original],
	);
	/** Its files say enough: who wrote it and when goes with them. */
	const quotesOnlyFiles = sourceHasNoQuotableBody && filesToBring.length > 0;
	const hasNothingToQuote = sourceHasNoQuotableBody && !quotesOnlyFiles;
	const needsQuoteRules =
		isQuoting && !documentHoldsQuote && !hasNothingToQuote;
	const {
		data: quoteRules,
		isLoading: quoteRulesAreLoading,
		isError: quoteRulesFailed,
	} = useQuery({
		queryKey: ["compose", "quote-rules"],
		queryFn: () => import("@remit/data-ports/quoted-message"),
		enabled: needsQuoteRules,
		// An installed app holds the script, so being offline is no reason to wait.
		networkMode: "always",
		staleTime: Infinity,
	});
	const quoteIsLoading = sourceBodyIsLoading || quoteRulesAreLoading;
	const quoteNeedsReload = needsQuoteRules && quoteRulesFailed;

	/**
	 * The message being answered has not arrived yet, so the quote's own fetch
	 * cannot have started — it picks its part out of what has not landed. A send
	 * pressed in this window went out carrying none of the original and was
	 * refused by nothing, because "no part picked" reads the same here as "this
	 * message has no part to pick" (#1030).
	 */
	const quoteSourceIsLoading = isQuoting && !original && !sourceBodyFailed;

	/**
	 * The message being answered arrived with nothing to quote. A forward of it is
	 * refused, because it would arrive holding nothing of the original at all. A
	 * reply goes out — it carries the answer and the thread's references either
	 * way — and says the original is not quoted in it.
	 *
	 * Not stated for a resumed draft, whose body already holds whatever quote it
	 * was saved with; this composer is not the one that assembles it.
	 */
	const quoteHasNoBody = isQuoting && !documentHoldsQuote && hasNothingToQuote;

	/**
	 * The original as it will be sent, and as it is shown while the answer is
	 * written — one value for both, because the two disagreeing is the whole of
	 * #845.5.
	 *
	 * Absent for a draft read back from the server: that document was saved with
	 * the quote already in it, so the editor holds it and appending a second copy
	 * would send the original twice.
	 */
	const wholeQuote = useMemo<QuotedOriginal | "too-large" | undefined>(() => {
		if (!isQuoting || !original || documentHoldsQuote || !quoteRules)
			return undefined;
		// A mail without a word in it is still passed on by who wrote it and when.
		const content =
			(sourceBodyIsEmpty && quoteMode === "forward") || quotesOnlyFiles
				? ""
				: sourceBody?.body;
		if (content === undefined) return undefined;
		return quoteOriginal(quoteRules, quoteMode, original.envelope, {
			kind: sourceBody?.kind ?? "text",
			content,
		});
	}, [
		isQuoting,
		original,
		documentHoldsQuote,
		sourceBody,
		sourceBodyIsEmpty,
		quotesOnlyFiles,
		quoteRules,
		quoteMode,
	]);
	// Apart from the quote itself, so a switch of mode only counts it again.
	const quote = useMemo(
		() =>
			wholeQuote &&
			wholeQuote !== "too-large" &&
			!quoteFits(wholeQuote, bodyMode)
				? "too-large"
				: wholeQuote,
		[wholeQuote, bodyMode],
	);
	const picturesLeftOut = useMemo(
		() =>
			isForwarding && !documentHoldsQuote && original && !quoteIsLoading
				? picturesLeftBehind(original.bodyParts, sourceBody)
				: [],
		[isForwarding, documentHoldsQuote, original, quoteIsLoading, sourceBody],
	);
	// The rules end a forward at the blank line under its header when the original
	// has no text. One that leaves nothing out was empty to begin with.
	const nothingWouldArrive =
		quote !== "too-large" &&
		filesToBring.length === 0 &&
		picturesLeftOut.length > 0 &&
		quote?.text.endsWith("\n\n") === true;
	const quotedOriginal =
		quote === "too-large" || nothingWouldArrive ? undefined : quote;
	const quoteMissing =
		quote === "too-large"
			? quote
			: quoteHasNoBody || nothingWouldArrive
				? "attachments-only"
				: undefined;
	const forwardRefusal =
		quoteMissing && quoteMode === "forward"
			? composeQuoteMissingMessage(quoteMode, quoteMissing)
			: undefined;

	/** Only the alert that the original won't be included lets a forward go without. */
	const forwardIsWaiting =
		isForwarding &&
		!documentHoldsQuote &&
		!quotedOriginal &&
		!quoteMissing &&
		!sourceBodyFailed &&
		!quoteNeedsReload;

	const senderName =
		original?.envelope.from[0]?.displayName ??
		original?.envelope.from[0]?.normalizedEmail;

	/**
	 * Makes a draft of each text that its own draft can't hold any more. The notice
	 * waits for the answer, because it says where the text is.
	 */
	const rescue = useCallback(
		(
			from: OpenDraft,
			texts: readonly DraftData[],
			notice: (isSaved: boolean) => PushErrorInput | undefined,
		) => {
			const kept = texts.map((text) => keepAsNewDraft(from, text));
			void Promise.all(kept.map(({ isSaved }) => isSaved)).then((saved) => {
				const waits = saved.indexOf(false);
				const told = kept.at(waits);
				const input = notice(waits === -1);
				if (told && input) notify(told.draft, "save", input);
			});
		},
		[keepAsNewDraft, notify],
	);
	/** Said in the alert that the draft is gone: a notice would cover that alert. */
	const [otherWentFrom, setOtherWentFrom] = useState<OpenDraft>();
	/** Nobody opens a draft that is gone, so its other texts become new drafts. */
	const moveOthersOut = useCallback(() => {
		const { others, isGone } = openDraft;
		const last = others.at(-1);
		if (!last) return;
		setOtherTexts(openDraft, []);
		if (isGone) setOtherWentFrom(openDraft);
		rescue(
			openDraft,
			others.map(({ edits }) => edits),
			(isSaved) =>
				isGone
					? undefined
					: {
							severity: "warning",
							title: goneTitle("The other text", isSaved),
							detail: goneDetail(last.draftSubject, isSaved),
						},
		);
	}, [openDraft, setOtherTexts, rescue]);

	// The draft id is a path segment, so Back after a send — or a restored tab —
	// reopens the composer on a row the send already filed and deleted. There is
	// no document left to reopen and nothing failed, so the surface closes the way
	// it closes on Send, also when the cached copy of that row is on the screen.
	// Text that was changed here or was kept has nowhere else to be, so then it
	// stays open and says so. Only the 404 is read this way; a lapsed session still
	// escalates.
	useEffect(() => {
		if (!isNotFound(draftError)) return;
		if (waitsForSession(draftPartitionKey, openDraft, placeRef.current)) return;
		const isUntouched =
			captureLoadedContentRef.current || loadedContentRef.current !== undefined;
		const isEdited = draftLoaded && fieldsDraft === openDraft && !isUntouched;
		if (
			isEdited ||
			takeUnsavedEdits(draftPartitionKey, openDraft, placeRef.current)
		) {
			markDraftGone(openDraft);
			return;
		}
		moveOthersOut();
		onClose();
	}, [
		draftError,
		draftLoaded,
		draftPartitionKey,
		markDraftGone,
		moveOthersOut,
		onClose,
		fieldsDraft,
		openDraft,
	]);
	useEffect(() => {
		if (!draftIsGone) return;
		dropNotices(openDraft, "save");
		moveOthersOut();
	}, [draftIsGone, dropNotices, openDraft, moveOthersOut]);

	/**
	 * With an empty account when none is chosen yet: such a message is only kept.
	 *
	 * A forward gets its quote last, once its files are in. Until then the draft
	 * says that its original is missing, so nobody can send it from anywhere, and
	 * whoever opens it completes it. The save that puts the original in says so
	 * with `null`, and so does an answer that became a reply.
	 */
	const typedContent = useCallback(
		(
			accountId = selectedAccountId ?? "",
			recipients: Recipients = {
				to: toAddresses,
				cc: ccAddresses,
				bcc: bccAddresses,
			},
			filesAreIn = filesToBring.length === 0,
		): DraftData | undefined => {
			if (fieldsDraft !== openDraft || (outboxMessageId && !draftLoaded))
				return;
			const quoted = filesAreIn ? quotedOriginal : undefined;
			const { htmlBody, textBody } = outgoingBody(
				bodyMode,
				body,
				composeLanguage,
				quoted,
			);
			return {
				accountId,
				toAddresses: recipients.to.map((address) => address.email),
				ccAddresses: recipients.cc.map((address) => address.email),
				bccAddresses: recipients.bcc.map((address) => address.email),
				subject,
				textBody,
				htmlBody,
				missingOriginalId:
					isForwarding && !documentHoldsQuote && !quoted
						? (askedOriginalId ??
							sourceMessageId ??
							original?.message.messageId)
						: null,
				...(sourceMessage && (mode === "reply" || mode === "reply-all")
					? replyThread(
							sourceMessage.envelope.messageIdValue,
							sourceMessage.references,
						)
					: savedThread),
			};
		},
		[
			selectedAccountId,
			toAddresses,
			ccAddresses,
			bccAddresses,
			fieldsDraft,
			openDraft,
			outboxMessageId,
			draftLoaded,
			bodyMode,
			body,
			composeLanguage,
			quotedOriginal,
			filesToBring,
			isForwarding,
			documentHoldsQuote,
			askedOriginalId,
			sourceMessageId,
			original,
			subject,
			sourceMessage,
			savedThread,
			mode,
		],
	);
	const draftPayload = useCallback(
		(...asked: Parameters<typeof typedContent>) => {
			const content = typedContent(...asked);
			return content?.accountId ? content : undefined;
		},
		[typedContent],
	);
	const openedGenerationRef = useRef<number>(undefined);
	const handleBodyChange = useCallback(
		(value: RichTextValue) => {
			if (documentGeneration !== latestGenerationRef.current) return;
			const isOpening =
				bodyMode === "rich" &&
				openedGenerationRef.current !== documentGeneration;
			openedGenerationRef.current = documentGeneration;
			if (isOpening)
				openedTextRef.current = {
					generation: documentGeneration,
					text: value.text,
				};
			const isAwaited = awaitsEditorReportRef.current;
			awaitsEditorReportRef.current = false;
			// The rich editor first reports what it opened with, in its own words.
			// Nobody typed that, so it is no change to a mail that is being sent.
			if (isOpening && openDraft.isBeingSent) return;
			if (isAwaited) editorReportRef.current = value;
			setBody(value);
		},
		[bodyMode, documentGeneration, openDraft],
	);

	/** What a person can change in a draft. Its original arriving is not an edit. */
	const editableContent = useCallback(
		(payload: DraftData) =>
			JSON.stringify([
				payload.accountId,
				payload.toAddresses,
				payload.ccAddresses,
				payload.bccAddresses,
				payload.subject,
				outgoingBody(bodyMode, body, editedLanguage, undefined),
			]),
		[bodyMode, body, editedLanguage],
	);
	const draftIsUnchanged = useCallback(
		(payload: DraftData) =>
			loadedContentRef.current === editableContent(payload),
		[editableContent],
	);

	/** What a draft that is gone was left with. Its other texts are rescued with it. */
	const takeLeftText = useCallback(
		(
			draft: OpenDraft,
		): { typed: DraftData; others: DraftData[] } | undefined => {
			const { leftWith: typed } = draft;
			if (!typed) return undefined;
			// The draft can be back, and then this text would be in both.
			cancelScheduledSave(draft);
			const others = draft.others.map(({ edits }) => edits);
			draft.leftWith = undefined;
			dropNotices(draft, "save", "send");
			dropUnsavedEdits(draft);
			if (others.length > 0) setOtherTexts(draft, []);
			return { typed, others };
		},
		[cancelScheduledSave, dropNotices, setOtherTexts],
	);
	/** Nobody knew that it was gone when it was left. */
	const reportLeftGone = useCallback(
		(draft: OpenDraft, subject: string, title?: string) => {
			const left = takeLeftText(draft);
			if (!left) return;
			rescue(draft, [...left.others, left.typed], (isSaved) => ({
				severity: title ? "error" : "warning",
				title: title ?? goneTitle("Your text", isSaved),
				detail: title
					? leftSendGoneDetail(subject, isSaved)
					: leftDraftGoneDetail(subject, isSaved),
				reportDetail: "The draft was gone by then.",
			}));
		},
		[takeLeftText, rescue],
	);

	const reportLeftSaveFailure = useCallback(
		(error: unknown, draft: OpenDraft, subject: string) => {
			// Thrown away on purpose, so there is no text to go back to.
			if (draft.isClosed) return;
			if (isDraftGone(error)) {
				reportLeftGone(draft, subject);
				return;
			}
			notify(draft, "save", {
				title: "Couldn't save draft",
				detail: leftSaveFailedDetail(error, {
					subject,
					hasId: draft.id !== undefined,
				}),
				reportDetail: reportedDetail(error),
				error,
			});
		},
		[reportLeftGone, notify],
	);

	const draftPayloadRef = useRef(draftPayload);
	draftPayloadRef.current = draftPayload;
	const ensureDraftForAttachment =
		useCallback(async (): Promise<DraftForAttachment> => {
			const savedId = await settledDraftId(openDraft);
			if (savedId) return { outcome: "ready", outboxMessageId: savedId };
			if (!isOpen(openDraft)) {
				return { outcome: "refused", reason: "The message was closed." };
			}
			if (!selectedAccountId) {
				return {
					outcome: "refused",
					reason: "Choose an account to send from before attaching a file.",
				};
			}
			// Somebody can have typed on during the wait.
			const payload = draftPayloadRef.current();
			if (!payload)
				return { outcome: "refused", reason: "The draft is still loading." };
			const saved = await saveImmediately(openDraft, payload);
			if (saved.outcome === "failed") {
				// The reason goes to the file, which is off the screen by then.
				if (!isOpen(openDraft))
					reportLeftSaveFailure(saved.error, openDraft, payload.subject);
				return {
					outcome: "refused",
					reason: `The draft could not be saved, so the file was not attached. ${plainReason(saved.error)}`,
				};
			}
			return {
				outcome: "ready",
				outboxMessageId: saved.draft.outboxMessageId,
			};
		}, [
			openDraft,
			isOpen,
			selectedAccountId,
			saveImmediately,
			reportLeftSaveFailure,
		]);

	const {
		items: attachmentItems,
		attach,
		retry: retryAttachment,
		remove: removeAttachment,
		load: loadAttachments,
		reset: resetAttachments,
		owns: ownsAttachment,
		isLoaded: attachmentsLoaded,
		refreshLinks: refreshAttachmentLinks,
		storedContent,
		onRemoved: onAttachmentRemoved,
		isBusy: attachmentsAreBusy,
		blockingReason: attachmentBlockingReason,
		bring: bringFiles,
		hasAll: hasAllFiles,
		addAll: addAllFiles,
		refused: refusedFiles,
		leaveOutRefused: leaveOutRefusedFiles,
	} = useComposeAttachments({
		ensureDraft: ensureDraftForAttachment,
		openDraft,
		place: place.name,
		isDraftGone: async (id) => (await findMail(id)) === "gone",
	});
	/** The files that a halfway forward has already can't be told apart after a move. */
	const awaitsOriginal =
		isForwarding &&
		!documentHoldsQuote &&
		!original &&
		attachmentItems.length > 0;
	const filesAreIn = !awaitsOriginal && hasAllFiles(filesToBring);
	const takenOutCount = openDraft.takenOut.size;
	/** Until it is complete, a forward stays on its account: a move gives it another id. */
	const savesUnder =
		filesAreIn || !openDraft.accountId
			? selectedAccountId
			: openDraft.accountId;
	/**
	 * A file that is on its way goes to the draft by its id, so From changes after
	 * it. One the server refused is asked again only by Send.
	 */
	const keepsAccount =
		attachmentsAreBusy || selectedAccountId === refusedAccountId;
	const autosavesUnder = keepsAccount
		? (openDraft.accountId ?? selectedAccountId)
		: savesUnder;

	// The save before this one may have gone through, so nothing kept this text.
	useEffect(() => {
		const payload = draftIsGone
			? draftPayload(undefined, undefined, filesAreIn)
			: undefined;
		if (payload) keepEdits(openDraft, payload);
	}, [draftIsGone, draftPayload, filesAreIn, keepEdits, openDraft]);

	const queryClient = useQueryClient();
	const inlineImages = useInlineImages({
		attach,
		owns: ownsAttachment,
		isLoaded: attachmentsLoaded,
		storedContent,
		refreshLinks: () => {
			if (!outboxMessageId) return Promise.resolve();
			return queryClient
				.fetchQuery({
					...outboxDetailOperationsGetOutboxMessageOptions({
						path: { outboxMessageId },
					}),
					staleTime: 0,
				})
				.then((draft) => refreshAttachmentLinks(draft.attachments));
		},
		onRemoved: onAttachmentRemoved,
		draftAttachments:
			draftData && draftData.outboxMessageId === outboxMessageId
				? draftData.attachments
				: [],
		pushError,
	});

	useEffect(() => {
		if (fieldsDraft !== openDraft) resetAttachments();
	}, [fieldsDraft, openDraft, resetAttachments]);

	useEffect(() => {
		if (!draftData || draftData.outboxMessageId !== outboxMessageId) return;
		// Until the server answers, this is the browser's old copy. A switch from
		// another draft starts that read one commit later.
		if (fieldsDraft !== openDraft || draftIsBeingRead) return;
		if (attachmentsLoadedForRef.current === draftData.outboxMessageId) return;
		attachmentsLoadedForRef.current = draftData.outboxMessageId;
		loadAttachments(draftData.attachments);
	}, [
		draftData,
		draftIsBeingRead,
		fieldsDraft,
		openDraft,
		outboxMessageId,
		loadAttachments,
	]);

	// What a saved draft has already comes first, and its first save gives a new
	// one the place to put them.
	const originalId = original?.message.messageId;
	useEffect(() => {
		if (fieldsDraft !== openDraft || (outboxMessageId && !draftLoaded)) return;
		bringFiles(originalId, filesToBring);
	}, [
		fieldsDraft,
		openDraft,
		outboxMessageId,
		draftLoaded,
		bringFiles,
		originalId,
		filesToBring,
	]);

	const sendMutation = useMutation({
		...outboxDetailOperationsSendOutboxMessageMutation(),
		networkMode: "always",
	});

	const deleteMutation = useMutation({
		...outboxDetailOperationsDeleteOutboxMessageMutation(),
	});

	const { data: config } = useQuery({
		...configOperationsGetConfigOptions(),
		staleTime: Infinity,
	});

	const selectedAccount = config?.accounts.find(
		(a) => a.accountId === selectedAccountId,
	);
	const selectedAccountMissingSmtp = selectedAccount
		? accountIsMissingSmtp(selectedAccount)
		: false;
	const [mailOffRefusal, setMailOffRefusal] = useState<
		{ accountId: string; reason: string } | undefined
	>();
	const selectedAccountMailOffReason =
		mailOffRefusal && mailOffRefusal.accountId === selectedAccountId
			? mailOffRefusal.reason
			: undefined;

	// An account that has never been to the language setting falls back to what
	// the browser already knows the user reads, which is an ordered answer.
	const configured = selectedAccount?.composeLanguages;
	const accountLanguages = useMemo(
		() =>
			configured && configured.length > 0
				? configured
				: defaultComposeLanguages(navigator.languages),
		[configured],
	);

	// The editor reopens the checker whenever the composer's language changes,
	// so the tag the chip and detection settle on is the only one it is ever
	// asked for.
	const spellcheck = useMemo(() => composeSpellcheck(pushError), [pushError]);

	const goneMessage = draftGoneMessage(isForwarding);
	const filledDraftRef = useRef<OpenDraft>(undefined);
	/** The save on the way out found it gone, so nobody could read the alert. */
	const goneOnCloseRef = useRef<OpenDraft>(undefined);
	const whenLeft = () => {
		const isEmpty = isFormEmpty(
			toAddresses,
			ccAddresses,
			bccAddresses,
			subject,
			body,
		);
		const typed = typedContent();
		// Left before it has loaded, so the text of the visit before is the last one.
		if (typed) openDraft.leftWith = isEmpty ? undefined : typed;
		const { isGone, isClosed } = openDraft;
		if (openDraft.isBeingSent) return;
		// Autosave waited for a file with the choice in From, and nothing asks for
		// that save any more.
		const waits =
			autosavesUnder !== savesUnder && selectedAccountId !== refusedAccountId;
		const chosen =
			waits && !isGone
				? draftPayload(savesUnder, undefined, filesAreIn)
				: undefined;
		if (chosen) saveDraft(openDraft, chosen);
		if (!isGone) return;
		if (goneOnCloseRef.current === openDraft) {
			reportLeftGone(openDraft, subject);
			return;
		}
		const left = takeLeftText(openDraft);
		if (!left) return;
		// A new message that opens in its place goes on with the text.
		const goesOn = isAddressAt(place);
		if (goesOn) keepAsNewMessage(openDraft, left.typed);
		// The alert that was there said the rest, so only a text that waits is news.
		rescue(
			openDraft,
			goesOn ? left.others : [...left.others, left.typed],
			(isSaved) =>
				isSaved || goesOn
					? undefined
					: {
							severity: "warning",
							title: isClosed
								? "Your last changes weren't sent"
								: goneTitle("Your text", isSaved),
							detail: isClosed
								? sentWithoutDetail(subject, "them", isSaved)
								: openFromDrafts(subject),
						},
		);
	};
	/** A choice in From that waits for a file, for the composer that opens here next. */
	const keepChoice = () => {
		const waits =
			autosavesUnder !== selectedAccountId &&
			selectedAccountId !== refusedAccountId;
		if (!waits || openDraft.isBeingSent || openDraft.isGone) return;
		const chosen = draftPayload(selectedAccountId, undefined, filesAreIn);
		if (chosen) keepEdits(openDraft, chosen);
	};
	const onUnmountRef = useRef({ whenLeft, keepChoice });
	// Once another draft is open, the fields are still those of the one before it.
	if (fieldsDraft === openDraft)
		onUnmountRef.current = { whenLeft, keepChoice };
	// The next new message starts empty while this one is saved or sent, and gets
	// this text back only when that fails. Another layout opens a new composer at
	// the same address, and that one goes on with this message.
	useEffect(
		() => () => {
			// Its first save can have given it an id that isn't in the address yet.
			const isStillHere = [outboxMessageIdRef.current, openDraft.id].some(
				(id) => isAddressAt(placeRef.current, id),
			);
			openDraft.isFilled = false;
			// The fields are empty when it is opened here again, and nobody emptied them.
			filledDraftRef.current = undefined;
			if (!isStillHere) openDraft.isLeft = true;
			const { whenLeft, keepChoice } = onUnmountRef.current;
			if (openDraft.isLeft) whenLeft();
			else keepChoice();
		},
		[openDraft],
	);
	// A reload closes no composer, and the draft has the account from before. A page
	// that is put aside can come back, and then the choice can still be taken back.
	useEffect(() => {
		const keep = ({ persisted }: PageTransitionEvent) => {
			if (!persisted) onUnmountRef.current.keepChoice();
		};
		window.addEventListener("pagehide", keep);
		return () => window.removeEventListener("pagehide", keep);
	}, []);
	// Every refusal carries the sentence that explains it. Send is never a
	// no-op: the state it reads has no way to be blocked without a reason. A
	// ready state carries the account the message goes out from, so the send
	// path has no condition of its own left to refuse on in silence.
	const readinessFor = useCallback(
		(toCount: number, unparsed: UnparsedField | undefined): SendReadiness => {
			if (isSending) return { status: "sending" };
			if (draftIsGone) return { status: "blocked", reason: goneMessage };
			if (newer)
				return { status: "blocked", reason: CHANGED_ELSEWHERE_MESSAGE };
			if (!selectedAccountId) {
				return { status: "blocked", reason: "Choose an account to send from." };
			}
			if (selectedAccountMailOffReason) {
				return { status: "blocked", reason: selectedAccountMailOffReason };
			}
			if (selectedAccountMissingSmtp) {
				return { status: "blocked", reason: SMTP_MISSING_MESSAGE };
			}
			if (quoteIsLoading || quoteSourceIsLoading || forwardIsWaiting) {
				return { status: "blocked", reason: QUOTE_LOADING_MESSAGE };
			}
			if (attachmentBlockingReason) {
				return { status: "blocked", reason: attachmentBlockingReason };
			}
			if (unparsed) {
				return { status: "blocked", reason: unparsedRefusal(unparsed) };
			}
			if (toCount === 0) {
				return { status: "blocked", reason: NO_TO_ADDRESS_MESSAGE };
			}
			// Last of the refusals: the others name something the writer can go and
			// fix, and this one names something about the message being forwarded
			// that they cannot. The banner above states it the whole time either
			// way, so the press is better spent on the fixable thing.
			if (forwardRefusal) {
				return { status: "blocked", reason: forwardRefusal };
			}
			return { status: "ready", accountId: selectedAccountId };
		},
		[
			isSending,
			draftIsGone,
			goneMessage,
			newer,
			selectedAccountId,
			selectedAccountMailOffReason,
			selectedAccountMissingSmtp,
			quoteIsLoading,
			quoteSourceIsLoading,
			forwardIsWaiting,
			attachmentBlockingReason,
			forwardRefusal,
		],
	);
	const sendReadiness = useMemo<SendReadiness>(
		() =>
			readinessFor(
				toAddresses.length + pendingTo.entries.length,
				firstUnparsed([{ label: "To", text: pendingTo.unparsed }]),
			),
		[readinessFor, toAddresses.length, pendingTo],
	);
	const sendState: ComposeSendState = sendReadiness;

	// An empty form is nothing to save, unless it is a saved draft somebody emptied.
	const savedDraftIsOpen = outboxMessageId !== undefined && draftLoaded;

	// The state, not the ref: an edit made during a send that fails is saved once
	// the send has settled.
	useEffect(() => {
		if (
			!savedDraftIsOpen &&
			isFormEmpty(toAddresses, ccAddresses, bccAddresses, subject, body)
		) {
			// Empty before its kept text has filled it is not emptied.
			if (filledDraftRef.current === openDraft) dropUnsavedEdits(openDraft);
			return;
		}
		if (fieldsDraft === openDraft) filledDraftRef.current = openDraft;
		// A new message without an account is never saved, and no save says which
		// files were taken out, so both are kept here for the next time it is opened.
		const isTyped =
			openDraft.keptUnder !== undefined ||
			subjectEditedRef.current ||
			body.text !== initialText ||
			takenOutCount > 0 ||
			toAddresses.length + ccAddresses.length + bccAddresses.length > 0;
		if (!openDraft.id && (toAddresses.length === 0 || !selectedAccountId)) {
			// A forward or a signature that nobody wrote in is no draft.
			if (!isTyped) return;
			const typed = typedContent(undefined, undefined, filesAreIn);
			if (typed) keepEdits(openDraft, typed);
		}
		const payload = draftPayload(autosavesUnder, undefined, filesAreIn);
		if (!payload) return;
		openDraft.isFilled = true;
		const isEditorReport =
			editorReportRef.current === body &&
			loadedContentRef.current !== undefined;
		if (captureLoadedContentRef.current || isEditorReport) {
			captureLoadedContentRef.current = false;
			if (isEditorReport) editorReportRef.current = undefined;
			loadedContentRef.current = editableContent(payload);
			return;
		}
		if (draftIsUnchanged(payload)) return;
		loadedContentRef.current = undefined;
		if (!isSending) saveDraft(openDraft, payload);
		// Typed after Send: it is here again when that fails. A Send that still adds
		// the files is of the whole message.
		else {
			const whole = filesAreIn
				? payload
				: draftPayload(selectedAccountId, undefined, true);
			const isChanged = !!whole && !isWhatWasSent(openDraft, whole);
			// A new forward adds the files and the quote by itself.
			openDraft.typedSince = isChanged
				? JSON.stringify(typedContent())
				: undefined;
			openDraft.typedWhole = isChanged ? JSON.stringify(whole) : undefined;
			if (isChanged || hasUnsavedEdits(openDraft, placeRef.current))
				keepEdits(openDraft, payload);
		}
	}, [
		isSending,
		filesAreIn,
		autosavesUnder,
		openDraft,
		fieldsDraft,
		savedDraftIsOpen,
		selectedAccountId,
		draftPayload,
		typedContent,
		keepEdits,
		initialText,
		draftIsUnchanged,
		editableContent,
		takenOutCount,
		toAddresses,
		ccAddresses,
		bccAddresses,
		subject,
		body,
		saveDraft,
	]);

	useEffect(() => {
		if (!closeRequestRef) return;
		closeRequestRef.current = async () => {
			// The mail is on its way, and a write now could stop it.
			if (openDraft.isBeingSent) return true;
			const committed = [
				fieldHandles.to.current?.commitPending(),
				fieldHandles.cc.current?.commitPending(),
				fieldHandles.bcc.current?.commitPending(),
			];
			if (committed.some((field) => field?.unparsed)) return false;
			const to = committed[0]?.addresses ?? toAddresses;
			const cc = committed[1]?.addresses ?? ccAddresses;
			const bcc = committed[2]?.addresses ?? bccAddresses;
			if (
				(!savedDraftIsOpen && isFormEmpty(to, cc, bcc, subject, body)) ||
				(!outboxMessageId &&
					!seed &&
					body.text === initialText &&
					!subject.trim() &&
					to.length + cc.length + bcc.length === 0)
			)
				return true;
			if (!selectedAccountId) return false;
			const payload = draftPayload(savesUnder, { to, cc, bcc }, filesAreIn);
			if (!payload) return false;
			// Its text becomes a new message.
			if (draftIsGone) return true;
			if (draftIsUnchanged(payload) || isSaved(openDraft, payload)) return true;
			const result = await saveImmediately(openDraft, payload);
			// The composer goes to that mail by itself when a repeated save found it.
			if (!isOpen(openDraft) || openDraft.isClosed) {
				if (result.outcome === "failed")
					reportLeftSaveFailure(result.error, openDraft, payload.subject);
				return undefined;
			}
			if (openDraft.isGone) goneOnCloseRef.current = openDraft;
			if (
				result.outcome === "saved" ||
				openDraft.isBeingSent ||
				openDraft.isGone
			)
				return true;
			return (
				!isDraftGone(result.error) && {
					saveFailed: closeUnsavedDetail(result.error),
				}
			);
		};
		return () => {
			closeRequestRef.current = null;
		};
	}, [
		closeRequestRef,
		filesAreIn,
		savesUnder,
		draftIsGone,
		savedDraftIsOpen,
		draftPayload,
		draftIsUnchanged,
		fieldHandles,
		initialText,
		seed,
		selectedAccountId,
		outboxMessageId,
		toAddresses,
		ccAddresses,
		bccAddresses,
		subject,
		body,
		saveImmediately,
		isSaved,
		reportLeftSaveFailure,
		openDraft,
		isOpen,
	]);

	useEffect(() => {
		if (!dropEditsRef) return;
		dropEditsRef.current = () => {
			dropNotices(openDraft, "save", "send");
			dropUnsavedEdits(openDraft);
			// Leaving it would keep the text.
			if (openDraft.isGone) closeDraft(openDraft);
		};
		return () => {
			dropEditsRef.current = null;
		};
	}, [dropEditsRef, dropNotices, openDraft, closeDraft]);

	const openInOutbox = useOpenOutboxDraft();
	// What was typed here since stays on screen, because nothing else has it.
	useEffect(() => {
		if (!wasSentElsewhere || draftIsGone) return;
		const typed = draftPayload(undefined, undefined, true);
		const isUntouched =
			captureLoadedContentRef.current || loadedContentRef.current !== undefined;
		const { id, status } = openDraft;
		if (typed && !isUntouched && !isWhatWasSent(openDraft, typed))
			markDraftGone(openDraft);
		else if (id && status && isOutboxListRow(status)) openInOutbox(id);
		else onClose();
	}, [
		wasSentElsewhere,
		draftIsGone,
		draftPayload,
		openDraft,
		markDraftGone,
		openInOutbox,
		onClose,
	]);

	/** What a person typed, to see whether they went on after Send. */
	const typedText = (
		{ to, cc, bcc }: Recipients = {
			to: toAddresses,
			cc: ccAddresses,
			bcc: bccAddresses,
		},
	) => JSON.stringify([to, cc, bcc, subject, body.text]);
	const typedTextRef = useRef(typedText);
	typedTextRef.current = typedText;

	const handleSend = useCallback(
		async (accountId: string, recipients: Recipients) => {
			// The editor's own Cmd+Enter comes here without the action bar, which
			// refuses a second press.
			if (openDraft.isBeingSent) return;
			const payload = draftPayload(accountId, recipients, true);
			if (!payload) return;
			const halfway =
				filesToBring.length > 0
					? draftPayload(accountId, recipients, false)
					: undefined;

			const sentText = typedTextRef.current(recipients);
			const { sent: sentBefore, turn } = openDraft;
			openDraft.sent = JSON.stringify(payload);
			openDraft.typedSince = undefined;
			openDraft.typedWhole = undefined;
			updateOpenDraft(openDraft, { isBeingSent: true });
			dismissRefusal();
			dropNotices(openDraft, "save", "send");
			try {
				// Over another draft it says which mail it is about, and the public
				// report does not.
				const reportSendFailure = (error: unknown, mayBeSent: boolean) =>
					notify(openDraft, "send", {
						title: "Couldn't send message",
						detail: openDraft.shownIn
							? sendFailedDetail(error)
							: leftSendFailedDetail(
									error,
									{
										subject: payload.subject,
										hasId: openDraft.id !== undefined,
									},
									mayBeSent,
								),
						reportDetail: reportedDetail(error),
						error,
					});
				const reportGone = () => {
					if (!openDraft.shownIn)
						reportLeftGone(openDraft, payload.subject, "Couldn't send message");
				};
				const finish = (
					messageId: string,
					mail?: RemitImapOutboxMessageResponse,
				) => {
					const { typedSince, isFilled, others } = openDraft;
					const typed = typedSince && !isFilled ? [JSON.parse(typedSince)] : [];
					const apart = others.flatMap(({ edits, isTypedHere }) =>
						isTypedHere ? [edits] : [],
					);
					rescue(openDraft, [...apart, ...typed], (isSaved) => ({
						severity: "warning",
						title:
							typed.length > 0
								? "Your last changes weren't sent"
								: "Your other text wasn't sent",
						detail: sentWithoutDetail(
							payload.subject,
							typed.length > 0 ? "them" : "it",
							isSaved,
						),
					}));
					closeDraft(openDraft);
					if (mail) putInOutboxList(queryClient, mail);
					else dropDraftFromOutboxList(queryClient, messageId);
					if (!isOpen(openDraft)) return;
					if (!isFilled || typedTextRef.current() === sentText) onClose();
					else markDraftGone(openDraft);
				};
				// The files need a draft to go to, and the quote goes in after them.
				const made =
					halfway && !(await settledDraftId(openDraft))
						? await saveImmediately(openDraft, halfway)
						: undefined;
				// That save has the text of the press, and nothing else has what came after.
				if (made && openDraft.typedSince)
					keepEdits(openDraft, JSON.parse(openDraft.typedSince));
				const missing =
					halfway && made?.outcome !== "failed"
						? await addAllFiles(openDraft)
						: undefined;
				if (openDraft.isGone) {
					openDraft.sent = sentBefore;
					reportGone();
					return;
				}
				if (missing) {
					openDraft.sent = sentBefore;
					notify(openDraft, "send", {
						title: "Couldn't send message",
						detail: openDraft.shownIn
							? `${missing.reason} ${missing.asksAgain ? "Press Send again." : "Nothing was sent."}`
							: `${quotedSubject(payload.subject)} wasn't sent. ${missing.reason} Open it again from Drafts.`,
						reportDetail: "A file of the original isn't on the draft.",
					});
					return;
				}
				const flushed =
					made?.outcome === "failed"
						? made
						: await saveImmediately(openDraft, payload, turn);
				// That save replaced what was typed while the files were added.
				if (openDraft.typedWhole && made?.outcome !== "failed")
					keepEdits(openDraft, JSON.parse(openDraft.typedWhole));

				if (flushed.outcome === "failed") {
					const { error } = flushed;
					if (isThatMail(error)) return;
					openDraft.sent = sentBefore;
					// The composer says it itself, right above Send.
					const isSaid =
						openDraft.shownIn > 0 &&
						(openDraft.newer !== undefined || openDraft.others.length > 0);
					if (isSaid && isChangedElsewhere(error)) return;
					if (!openDraft.isGone || !isDraftGone(error))
						reportSendFailure(error, openDraft.mayBeSent);
					else if (
						openDraft.id &&
						!isNotFound(error) &&
						isWhatWasSent(openDraft, payload)
					)
						finish(openDraft.id);
					else reportGone();
					return;
				}

				// Said here, because another draft can be open by now.
				if (flushed.draft.accountId !== accountId) {
					reportRefusal("Couldn't send message", flushed);
					return;
				}

				const messageId = flushed.draft.outboxMessageId;
				const mayBeSentBefore = openDraft.mayBeSent;
				markMayBeSent(openDraft, true);
				const answer = await sendMutation
					.mutateAsync({
						path: { outboxMessageId: messageId },
						...(payload.missingOriginalId && {
							query: { withoutOriginal: true },
						}),
					})
					.then(
						(mail) => ({ mail }),
						(error: unknown) => ({ error }),
					);
				if ("mail" in answer) {
					finish(messageId, answer.mail);
					return;
				}

				const { error } = answer;
				if (!mayHaveHappened(error)) markMayBeSent(openDraft, mayBeSentBefore);
				// The one before can have arrived late, and then this one is refused.
				const found = openDraft.mayBeSent
					? await findMail(messageId)
					: undefined;
				if (isNotFound(error) || found === "gone") {
					markDraftGone(openDraft);
					reportGone();
					return;
				}
				if (found && remitHasMail(found.status)) {
					finish(messageId, found);
					return;
				}
				if (found && found.status !== "draft" && found.lastError) {
					// Remit's own sentence says that it wasn't sent, and what to do.
					notify(openDraft, "send", {
						title: "Couldn't send message",
						detail: openDraft.shownIn
							? found.lastError
							: `${quotedSubject(payload.subject)} wasn't sent. ${found.lastError}`,
						reportDetail: reportedDetail(error),
						error,
					});
				} else {
					const reason = mailSyncOffReason(error);
					if (reason) setMailOffRefusal({ accountId, reason });
					reportSendFailure(error, openDraft.mayBeSent);
				}
			} finally {
				updateOpenDraft(openDraft, { isBeingSent: false });
			}
		},
		[
			draftPayload,
			keepEdits,
			rescue,
			filesToBring,
			addAllFiles,
			reportLeftGone,
			notify,
			dropNotices,
			markDraftGone,
			saveImmediately,
			sendMutation,
			openDraft,
			isOpen,
			closeDraft,
			queryClient,
			dismissRefusal,
			reportRefusal,
			onClose,
		],
	);

	const handleDiscard = useCallback(() => {
		dropNotices(openDraft, "save", "send");
		closeDraft(openDraft);
		if (!draftIsGone) {
			// A new message can be getting its id right now.
			void settledDraftId(openDraft).then((savedId) => {
				if (!savedId) return;
				deleteMutation
					.mutateAsync({ path: { outboxMessageId: savedId } })
					.catch((error: unknown) => {
						// Gone already, which is what was asked for.
						if (!isNotFound(error)) throw error;
					})
					.then(() => dropDraftFromOutboxList(queryClient, savedId))
					.catch((error: unknown) => {
						pushError({
							title: "Couldn't discard draft",
							detail: mayHaveHappened(error)
								? `${plainReason(error)} ${quotedSubject(subject)} may still be in Drafts. If it is, delete it there.`
								: plainReason(error),
							reportDetail: reportedDetail(error),
							error,
						});
					});
			});
		}
		if (isOpen(openDraft)) onClose();
	}, [
		closeDraft,
		dropNotices,
		openDraft,
		isOpen,
		subject,
		draftIsGone,
		deleteMutation,
		queryClient,
		pushError,
		onClose,
	]);

	/**
	 * Text that the app knows to be on this screen alone. What waits for its autosave
	 * goes without a question: Discard deletes the draft it would be saved in.
	 */
	const holdsUnsavedText = (): boolean => {
		if (outboxMessageId && !draftLoaded)
			return hasUnsavedEdits(openDraft, placeRef.current);
		if (isFormEmpty(toAddresses, ccAddresses, bccAddresses, subject, body))
			return false;
		if (draftIsGone || filledUnsavedRef.current) return true;
		const opened = openedTextRef.current;
		const openedText =
			opened?.generation === documentGeneration ? opened.text : initialText;
		// A reply that nobody wrote in has recipients, a subject and a signature.
		const isTyped =
			recipientEdits.hasAdded ||
			(subjectEditedRef.current && subject.trim() !== "") ||
			(body.text.trim() !== "" && body.text !== openedText);
		if (!isTyped) return false;
		return !autosavesUnder || saveState.status === "error";
	};
	const requestDiscard = () => {
		if (!other && !holdsUnsavedText()) {
			handleDiscard();
			return;
		}
		// It would lie over the question on a desktop, and says the same.
		dropNotices(openDraft, "save");
		setAsks("draft");
	};

	// The refusal is announced first and moved to second. Focus alone carried
	// nothing to a screen reader — the banner above was already on screen, so
	// the press read as the button doing nothing.
	const reportBlocked = useCallback(
		(reason: string) => {
			dismissRefusal();
			// The reason can quote a recipient as typed or name an attachment.
			refusalBannerRef.current = pushError({
				title: "Can't send yet",
				detail: reason,
				reportDetail: "The message is not ready to send.",
			});
			if (reason === SMTP_MISSING_MESSAGE) smtpConfigureRef.current?.focus();
			if (reason === CHANGED_ELSEWHERE_MESSAGE) otherTextRef.current?.focus();
			if (reason === attachmentBlockingReason) leaveOutRef.current?.focus();
		},
		[pushError, dismissRefusal, attachmentBlockingReason],
	);

	/**
	 * Send goes out to the addresses on screen, not to the ones the fields have
	 * got round to committing. Each field commits on blur behind a timer, and the
	 * press that sends is the press that blurs — so a recipient typed and left in
	 * the field is taken here, in the same tick, before the message is judged to
	 * have anywhere to go (#845.6).
	 */
	const attemptSend = useCallback(() => {
		if (sendReadiness.status === "sending") return;

		const to = fieldHandles.to.current?.commitPending();
		const cc = fieldHandles.cc.current?.commitPending();
		const bcc = fieldHandles.bcc.current?.commitPending();
		const recipients: Recipients = {
			to: to?.addresses ?? toAddresses,
			cc: cc?.addresses ?? ccAddresses,
			bcc: bcc?.addresses ?? bccAddresses,
		};

		const readiness = readinessFor(
			recipients.to.length,
			firstUnparsed([
				{ label: "To", text: to?.unparsed ?? "" },
				{ label: "Cc", text: cc?.unparsed ?? "" },
				{ label: "Bcc", text: bcc?.unparsed ?? "" },
			]),
		);
		if (readiness.status === "sending") return;
		if (readiness.status === "blocked") {
			reportBlocked(readiness.reason);
			return;
		}
		void handleSend(readiness.accountId, recipients);
	}, [
		sendReadiness.status,
		fieldHandles,
		toAddresses,
		ccAddresses,
		bccAddresses,
		readinessFor,
		reportBlocked,
		handleSend,
	]);

	const editRecipients =
		(
			field: RecipientField,
			before: AddressEntry[],
			set: (after: AddressEntry[]) => void,
		) =>
		(after: AddressEntry[]) => {
			recipientEdits.record(field, before, after);
			set(after);
		};
	const editSubject = (value: string) => {
		subjectEditedRef.current = true;
		setSubject(value);
	};

	const handleAccountChange = useCallback(
		(acct: RemitImapAccountResponse) => {
			setSelectedAccountId(acct.accountId);
			setRefusedAccountId(undefined);
			dismissRefusal();
		},
		[dismissRefusal],
	);

	const [otherIsOpen, setOtherIsOpen] = useState(false);
	/** What is thrown away once the person says yes. */
	const [asks, setAsks] = useState<"draft" | "other text">();
	const other = newer
		? { edits: editsIn(newer), isTypedHere: false, draftSubject: subject }
		: others.at(-1);
	/** What is on the screen, as the draft would have it. */
	const shownText = other && typedContent(undefined, undefined, filesAreIn);
	const putOtherInDraft = () => {
		if (!other || !shownText) return;
		cancelScheduledSave(openDraft);
		dropUnsavedEdits(openDraft);
		setOtherTexts(openDraft, [
			...(newer ? others : others.slice(0, -1)),
			{
				edits: shownText,
				isTypedHere: !other.isTypedHere,
				draftSubject: other.edits.subject,
			},
		]);
		dismissRefusal();
		if (newer) takeRemitText(openDraft, newer);
		fillFields(other.edits, !!newer);
	};
	const keepMine = () => {
		const mine = draftPayload(autosavesUnder, undefined, filesAreIn);
		if (!newer || !other || !mine) return;
		setOtherTexts(openDraft, [...others, other]);
		dismissRefusal();
		// Somebody chose, so this may be written over.
		openDraft.known = [textIdOf(newer)];
		updateOpenDraft(openDraft, { newer: undefined });
		saveDraft(openDraft, mine);
	};
	/** It has no id yet, so it goes on here. */
	const keepAsNew = () => {
		startNewDraft(openDraft);
		const typed = draftPayload(autosavesUnder, undefined, filesAreIn);
		if (typed) saveDraft(openDraft, typed);
	};
	const otherFields = other
		? (
				[
					["To", "toAddresses"],
					["Cc", "ccAddresses"],
					["Bcc", "bccAddresses"],
					["Subject", "subject"],
				] as const
			)
				.map(([label, field]) => [
					label,
					String(other.edits[field] ?? ""),
					String(shownText?.[field] ?? ""),
				])
				.filter(([, value, shown]) => value !== shown)
				.map(([label, value]) => [label, value] as const)
		: [];

	return (
		<ComposeFormShell
			layout={layout}
			onDropFiles={(files) => {
				void attach(files);
			}}
			banner={
				<>
					{draftIsGone ? (
						<Alert
							data-testid="compose-draft-gone"
							className="mx-2 my-2 w-auto *:[svg]:text-warning"
						>
							<TriangleAlert aria-hidden="true" />
							<AlertDescription>
								<div>
									{openDraft.isClosed ? SENT_WITHOUT_LAST_CHANGES : goneMessage}
									{otherWentFrom === openDraft
										? ` ${OTHER_IS_IN_DRAFTS}`
										: null}
								</div>
								<Button
									variant="secondary"
									className="mt-2 h-11 desktop:h-8"
									onClick={() => {
										dismissRefusal();
										if (openDraft.id) onDraftCreated(undefined);
										else keepAsNew();
									}}
								>
									{KEEP_AS_NEW_DRAFT}
								</Button>
							</AlertDescription>
						</Alert>
					) : null}
					{selectedAccount && selectedAccountMissingSmtp ? (
						<ComposeSmtpAlert
							onConfigure={() => configureSmtp(selectedAccount.accountId)}
							configureRef={smtpConfigureRef}
						/>
					) : null}
					{quoteMissing ? (
						<ComposeQuoteMissingAlert
							mode={quoteMode}
							reason={quoteMissing}
							leftBehind={isForwarding ? picturesLeftOut : undefined}
						/>
					) : picturesLeftOut.length > 0 ? (
						<ComposeLeftBehindAlert pictures={picturesLeftOut} />
					) : mayMissFiles && !isQuoting ? (
						<ComposeMayMissFilesAlert />
					) : null}
					{sourceBodyFailed || quoteNeedsReload ? (
						<Alert
							data-testid="compose-quote-failed"
							className="mx-2 my-2 w-auto *:[svg]:text-warning"
						>
							<TriangleAlert aria-hidden="true" />
							<AlertDescription>
								<div>
									{quoteNeedsReload
										? quoteNeedsReloadMessage(quoteMode)
										: isForwarding
											? FORWARD_FAILED_MESSAGE
											: QUOTE_FAILED_MESSAGE}
								</div>
								{quoteNeedsReload ? null : (
									<Button
										size="sm"
										variant="secondary"
										className="mt-2"
										onClick={() => {
											if (original) void refetchSourceBody();
											else void refetchAskedOriginal();
										}}
									>
										Try again
									</Button>
								)}
							</AlertDescription>
						</Alert>
					) : null}
				</>
			}
			header={
				<WiredComposeHeader
					replyFrom={
						mode === "reply" || mode === "reply-all"
							? { email: selectedAccount?.email }
							: undefined
					}
					isLoading={isLoading}
					documentGeneration={documentGeneration}
					selectedAccountId={selectedAccountId}
					onAccountChange={handleAccountChange}
					toAddresses={toAddresses}
					setToAddresses={editRecipients("to", toAddresses, setToAddresses)}
					ccAddresses={ccAddresses}
					setCcAddresses={editRecipients("cc", ccAddresses, setCcAddresses)}
					bccAddresses={bccAddresses}
					setBccAddresses={editRecipients("bcc", bccAddresses, setBccAddresses)}
					showCc={showCc}
					setShowCc={setShowCc}
					showBcc={showBcc}
					setShowBcc={setShowBcc}
					subject={subject}
					setSubject={editSubject}
					fieldHandles={fieldHandles}
					onToPendingChange={setPendingTo}
					notice={
						newer ? (
							<ComposeNotSavedRow
								onShow={() => {
									setOtherIsOpen(true);
									otherTextRef.current?.focus();
								}}
							/>
						) : undefined
					}
				/>
			}
			quoted={
				quotedOriginal ? (
					<QuotedText
						text={quotedOriginal.text}
						html={quotedOriginal.html}
						senderName={senderName}
					/>
				) : undefined
			}
			attachments={
				<>
					{refusedFiles.length > 0 ? (
						<ComposeRefusedFiles
							filenames={refusedFiles.map(({ filename }) => filename)}
							onLeaveOut={leaveOutRefusedFiles}
							leaveOutRef={leaveOutRef}
						/>
					) : null}
					<ComposeAttachments
						items={attachmentItems}
						onRemove={(key) => {
							void removeAttachment(key);
						}}
						onRetry={(key) => {
							void retryAttachment(key);
						}}
					/>
				</>
			}
			actionBar={
				<>
					{other ? (
						// It gives up its room before the text does.
						<div className="min-h-0 shrink-[999] overflow-y-auto">
							<ComposeOtherTextAlert
								reason={
									newer
										? "not-saved"
										: other.isTypedHere
											? "not-in-draft"
											: "replaced"
								}
								fields={otherFields}
								text={other.edits.textBody ?? ""}
								onUse={putOtherInDraft}
								onKeepMine={newer ? keepMine : undefined}
								onDelete={newer ? undefined : () => setAsks("other text")}
								isOpen={otherIsOpen}
								onOpenChange={setOtherIsOpen}
								showRef={otherTextRef}
							/>
						</div>
					) : null}
					<ComposeActionBar
						send={sendState}
						onSend={attemptSend}
						onBlocked={reportBlocked}
						onDiscard={requestDiscard}
						save={
							openDraft.isClosed
								? undefined
								: draftIsGone
									? { status: "error" }
									: newer
										? NOT_SAVED
										: saveState
						}
						onAttach={(files) => {
							void attach(files);
						}}
						formatting={
							isPhone
								? {
										isOpen: formattingIsOpen,
										onToggle: () => setFormattingIsOpen((isOpen) => !isOpen),
									}
								: undefined
						}
					/>
					<ConfirmPrompt
						isOpen={asks === "draft"}
						title="Discard draft?"
						description={
							other
								? "This draft has another text, above Send. Discard throws that away too."
								: DISCARD_UNSAVED_QUESTION
						}
						confirmLabel="Discard"
						cancelLabel="Keep editing"
						destructive
						onConfirm={handleDiscard}
						onCancel={() => setAsks(undefined)}
					/>
					<ConfirmPrompt
						isOpen={asks === "other text"}
						title="Delete the other text?"
						description="It isn't saved anywhere else."
						confirmLabel="Delete it"
						cancelLabel="Keep it"
						destructive
						onConfirm={() => {
							setAsks(undefined);
							setOtherIsOpen(false);
							setOtherTexts(openDraft, others.slice(0, -1));
						}}
						onCancel={() => setAsks(undefined)}
					/>
				</>
			}
		>
			<Suspense
				fallback={
					<div aria-hidden="true" className="grid gap-2 px-3 py-2">
						<Skeleton className="h-8" />
						<Skeleton className="h-20" />
					</div>
				}
			>
				<div className="contents" inert={isLoading}>
					<LazyComposeBody
						key={documentGeneration}
						mode={bodyMode}
						onModeChange={setBodyMode}
						initialHtml={initialHtml}
						initialText={initialText}
						onChange={handleBodyChange}
						onSubmit={attemptSend}
						// A plain draft that arrives on a phone leaves the keyboard down.
						initialCaret={
							mode === "new" && (isDesktop || bodyMode === "rich")
								? "start"
								: undefined
						}
						onConversionError={pushError}
						languages={accountLanguages}
						initialLanguage={draftLanguage}
						onLanguageChange={setLanguage}
						spellcheck={spellcheck}
						insertion={pendingInsertion}
						onInserted={setInsertedVersion}
						inlineImages={inlineImages}
						toolbarHidden={isPhone && !formattingIsOpen}
					/>
				</div>
			</Suspense>
		</ComposeFormShell>
	);
};
