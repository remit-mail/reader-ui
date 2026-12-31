import { configOperationsGetConfigOptions } from "@remit/api-http-client/@tanstack/react-query.gen.ts";
import { ConfirmPrompt, FailureAlert, SidePanel } from "@remit/ui";
import { useQuery } from "@tanstack/react-query";
import { useCallback, useRef, useState } from "react";
import {
	useAdoptComposeDraft,
	useCloseCompose,
	useComposeDraftId,
} from "../../routing";
import { type CloseAnswer, ComposeForm } from "./ComposeForm";
import { composeSurfaceTitle } from "./compose-title";
import { DISCARD_UNSAVED_QUESTION } from "./draft-failure-copy";

export const MobileComposeSheet = () => {
	const outboxMessageId = useComposeDraftId();
	const adoptCreatedDraft = useAdoptComposeDraft();
	const closeCompose = useCloseCompose();
	const closeRequestRef = useRef<(() => Promise<CloseAnswer>) | null>(null);
	const dropEditsRef = useRef<(() => void) | null>(null);
	const contentRef = useRef<HTMLDivElement>(null);
	const closingRef = useRef(false);
	const [showConfirm, setShowConfirm] = useState(false);
	const [saveFailure, setSaveFailure] = useState<string>();

	const {
		isError: isConfigError,
		error: configError,
		refetch: refetchConfig,
	} = useQuery({
		...configOperationsGetConfigOptions(),
		staleTime: Infinity,
	});

	const requestClose = useCallback(async () => {
		if (closingRef.current) return;
		closingRef.current = true;
		try {
			const request = closeRequestRef.current;
			const answer = request ? await request() : true;
			if (answer === true) closeCompose();
			else if (answer !== undefined) {
				setSaveFailure(answer ? answer.saveFailed : undefined);
				setShowConfirm(true);
			}
		} finally {
			closingRef.current = false;
		}
	}, [closeCompose]);

	const handleConfirmDiscard = useCallback(() => {
		setShowConfirm(false);
		dropEditsRef.current?.();
		closeCompose();
	}, [closeCompose]);

	const handleCancelDiscard = useCallback(() => {
		setShowConfirm(false);
	}, []);

	return (
		<>
			<SidePanel
				open
				onClose={() => void requestClose()}
				title={composeSurfaceTitle(outboxMessageId)}
				width="two-thirds"
				isPlace
				fill
				// The fields of a draft that is loading take no focus, and the control
				// after them is Send.
				initialFocus={outboxMessageId ? contentRef : undefined}
			>
				{isConfigError ? (
					<div className="p-6">
						<FailureAlert
							title="Couldn't load compose"
							error={configError}
							onRetry={() => {
								refetchConfig();
							}}
						/>
					</div>
				) : (
					<div ref={contentRef} tabIndex={-1} className="h-full outline-none">
						<ComposeForm
							mode="new"
							outboxMessageId={outboxMessageId}
							onDraftCreated={adoptCreatedDraft}
							closeRequestRef={closeRequestRef}
							dropEditsRef={dropEditsRef}
							onClose={closeCompose}
						/>
					</div>
				)}
			</SidePanel>

			<ConfirmPrompt
				isOpen={showConfirm}
				title={saveFailure ? "Couldn't save draft" : "Discard draft?"}
				description={saveFailure ?? DISCARD_UNSAVED_QUESTION}
				confirmLabel="Discard"
				cancelLabel="Keep editing"
				destructive
				onConfirm={handleConfirmDiscard}
				onCancel={handleCancelDiscard}
			/>
		</>
	);
};
