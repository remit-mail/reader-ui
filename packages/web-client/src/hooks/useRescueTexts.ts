import { outboxOperationsListOutboxMessagesOptions } from "@remit/api-http-client/@tanstack/react-query.gen.ts";
import { useQuery } from "@tanstack/react-query";
import { useEffect, useRef } from "react";
import { isNotFound } from "../lib/error-classifier";
import { newOpenDraft } from "../lib/open-draft";
import { remitHasMail } from "../lib/outbox-status";
import { checkSession } from "../lib/session";
import { useDropNotices } from "./useDropNotices";
import {
	checkKeptTexts,
	draftsWithKeptText,
	freeKeptTexts,
	hasKeptTexts,
	keptMayBeSent,
	NEW_MESSAGE,
	readMail,
	takeUnsavedEdits,
	useSaveDraft,
	type WaitingText,
	waitingTexts,
} from "./useSaveDraft";

const isGone = (outboxMessageId: string): Promise<boolean> =>
	readMail(outboxMessageId).then(() => false, isNotFound);

/**
 * Text that only this tab has ends up in Drafts, also when nobody has its message
 * open. A draft can be sent or deleted on another device, and the list of drafts is
 * where this tab sees that. An answer also says that remit can be reached, so a
 * text that couldn't be saved before is saved then.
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
		...outboxOperationsListOutboxMessagesOptions(),
		enabled: false,
	});

	const rescue = async () => {
		if (!hasKeptTexts()) return;
		const partitionKey = await checkSession().then(
			(session) => session?.partitionKey,
			() => undefined,
		);
		checkKeptTexts(partitionKey);
		for (const id of draftsWithKeptText()) {
			const mail = data?.items.find((mail) => mail.outboxMessageId === id);
			// Sent from here, it can still fail, and then that mail has the text.
			if (mail && (!remitHasMail(mail.status) || keptMayBeSent(id))) continue;
			if (!mail && !(await isGone(id))) continue;
			// Somebody can have opened it since.
			if (!draftsWithKeptText().includes(id)) continue;
			dropNotices({ id, keptUnder: undefined }, "save", "send");
			freeKeptTexts(id);
		}
		const texts: WaitingText[] = JSON.parse(waitingTexts());
		for (const { key, place, isOpen, mayBeSent } of texts) {
			// The composer at this address takes it itself.
			const isAskedFor = location.pathname.endsWith(`/${place}`);
			if (isOpen || mayBeSent || isAskedFor) continue;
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
	useEffect(() => {
		if (dataUpdatedAt === 0) return;
		lastRef.current = lastRef.current.then(() => rescueRef.current());
	}, [dataUpdatedAt]);
};
