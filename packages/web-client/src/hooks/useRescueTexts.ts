import { useQuery } from "@tanstack/react-query";
import { useEffect, useRef } from "react";
import { newOpenDraft } from "../lib/open-draft";
import { remitHasMail } from "../lib/outbox-status";
import { checkSession } from "../lib/session";
import { useDropNotices } from "./useDropNotices";
import { outboxListOptions } from "./useOutboxList";
import {
	checkKeptTexts,
	draftsWithKeptText,
	findMail,
	freeKeptTexts,
	hasKeptTexts,
	isAddressAt,
	keptMayBeSent,
	NEW_MESSAGE,
	takeUnsavedEdits,
	useSaveDraft,
	type WaitingText,
	waitingTexts,
} from "./useSaveDraft";

/** The others wait for a person, or the composer at their address takes them. */
const isLeftToSave = ({
	isOpen,
	isSaving,
	mayBeSent,
	failure,
	place,
}: WaitingText): boolean =>
	!isOpen &&
	!isSaving &&
	!mayBeSent &&
	!failure &&
	!isAddressAt({ name: place });

/**
 * Text that only this tab has ends up in Drafts, also when nobody has its message
 * open. A draft can be sent or deleted on another device, and the list of drafts is
 * where this tab sees that. A text is saved once: when that fails, it stays here and
 * waits for a person.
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

	const rescue = async () => {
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
				(await findMail(id));
			if (!mail) continue;
			// Sent from here, it can still fail, and then that mail has the text.
			if (mail !== "gone" && (!remitHasMail(mail.status) || keptMayBeSent(id)))
				continue;
			// Somebody can have opened it since.
			if (!draftsWithKeptText().includes(id)) continue;
			dropNotices({ id, keptUnder: undefined }, "save", "send");
			freeKeptTexts(id, { sent: mail === "gone" ? undefined : mail });
		}
		for (const { key } of waitingTexts()) {
			// Somebody can have opened or deleted it during the save before.
			const text = waitingTexts().find((text) => text.key === key);
			if (!text || !isLeftToSave(text)) continue;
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
		if (dataUpdatedAt > 0)
			lastRef.current = lastRef.current.then(() => rescueRef.current());
	}, [dataUpdatedAt]);
};
