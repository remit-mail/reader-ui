import { onlineManager, useQuery } from "@tanstack/react-query";
import { useCallback, useEffect, useRef, useSyncExternalStore } from "react";
import { isNotFound } from "../lib/error-classifier";
import { newOpenDraft, watchOpenDrafts } from "../lib/open-draft";
import { remitHasMail } from "../lib/outbox-status";
import { checkSession } from "../lib/session";
import { useDropNotices } from "./useDropNotices";
import { outboxListOptions } from "./useOutboxList";
import {
	checkKeptTexts,
	draftsWithKeptText,
	freeKeptTexts,
	hasKeptTexts,
	isAddressAt,
	keptMayBeSent,
	NEW_MESSAGE,
	nextTryAt,
	readMail,
	takeUnsavedEdits,
	useSaveDraft,
	type WaitingText,
	waitingTexts,
} from "./useSaveDraft";

const readOne = (outboxMessageId: string) =>
	readMail(outboxMessageId).catch((error: unknown) =>
		isNotFound(error) ? "gone" : "unknown",
	);

/** The others wait for a person, or the composer at their address takes them. */
const isLeftToSave = ({
	isOpen,
	isSaving,
	mayBeSent,
	place,
}: WaitingText): boolean =>
	!isOpen && !isSaving && !mayBeSent && !isAddressAt({ name: place });

const firstRetryAt = (): number =>
	Math.min(
		...waitingTexts().flatMap((text) =>
			text.failure && isLeftToSave(text) ? [nextTryAt(text.failure)] : [],
		),
	);

/**
 * Text that only this tab has ends up in Drafts, also when nobody has its message
 * open. A draft can be sent or deleted on another device, and the list of drafts is
 * where this tab sees that. An answer also says that remit can be reached, so a
 * text that couldn't be saved before is saved then. One that fails is tried again
 * less and less often, and one that remit refuses waits for a person.
 */
export const useRescueTexts = (): void => {
	const dropNotices = useDropNotices();
	const { saveAsDraft } = useSaveDraft({
		place: NEW_MESSAGE,
		onDraftCreated: () => undefined,
		onIdFound: () => undefined,
		onDraftSaved: (_saved, draft) => dropNotices(draft, "save", "send"),
		onSaveFailed: () => undefined,
	});
	// Whoever shows the list asks for it.
	const { data, dataUpdatedAt } = useQuery({
		...outboxListOptions(),
		enabled: false,
	});

	const rescue = async (now: number) => {
		if (!hasKeptTexts()) return;
		const partitionKey = await checkSession().then(
			(session) => session?.partitionKey,
			() => undefined,
		);
		checkKeptTexts(partitionKey);
		for (const id of draftsWithKeptText()) {
			// The list doesn't have a mail that is sent.
			const mail =
				data?.items.find((mail) => mail.outboxMessageId === id) ??
				(await readOne(id));
			if (mail === "unknown") continue;
			// Sent from here, it can still fail, and then that mail has the text.
			if (mail !== "gone" && (!remitHasMail(mail.status) || keptMayBeSent(id)))
				continue;
			// Somebody can have opened it since.
			if (!draftsWithKeptText().includes(id)) continue;
			dropNotices({ id, keptUnder: undefined }, "save", "send");
			freeKeptTexts(id);
		}
		for (const { key } of waitingTexts()) {
			// Somebody can have opened or deleted it during the save before.
			const text = waitingTexts().find((text) => text.key === key);
			if (!text || !isLeftToSave(text)) continue;
			if (nextTryAt(text.failure) > now) continue;
			const draft = newOpenDraft(undefined);
			draft.isLeft = true;
			draft.keptUnder = key;
			const edits = takeUnsavedEdits(partitionKey, draft, NEW_MESSAGE);
			if (edits) await saveAsDraft(draft, edits);
		}
	};
	const rescueRef = useRef(rescue);
	rescueRef.current = rescue;
	const lastRef = useRef<Promise<void>>(Promise.resolve());
	const runNext = useCallback((now: number) => {
		lastRef.current = lastRef.current.then(() => rescueRef.current(now));
	}, []);
	useEffect(() => {
		if (dataUpdatedAt > 0) runNext(Date.now());
	}, [dataUpdatedAt, runNext]);
	const retryAt = useSyncExternalStore(watchOpenDrafts, firstRetryAt);
	const isOnline = useSyncExternalStore(onlineManager.subscribe, () =>
		onlineManager.isOnline(),
	);
	useEffect(() => {
		if (!isOnline || retryAt === Number.POSITIVE_INFINITY) return;
		// It can go off before the clock gets there, and nothing would set it again.
		const timer = setTimeout(() => runNext(retryAt), retryAt - Date.now());
		return () => clearTimeout(timer);
	}, [isOnline, retryAt, runNext]);
};
