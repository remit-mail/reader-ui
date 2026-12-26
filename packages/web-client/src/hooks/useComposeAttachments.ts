import {
	outboxAttachmentOperationsCompleteOutboxAttachmentMutation,
	outboxAttachmentOperationsRenewOutboxAttachmentMutation,
	outboxDetailOperationsCopyOutboxAttachmentMutation,
	outboxDetailOperationsMintOutboxAttachmentMutation,
	outboxDetailOperationsUpdateOutboxMessageMutation,
} from "@remit/api-http-client/@tanstack/react-query.gen.ts";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useRef, useState, useSyncExternalStore } from "react";
import { codedApiErrorBody, wrapHttpFailure } from "../lib/api";
import {
	type AttachmentTransport,
	ComposeAttachmentController,
	type DraftForAttachment,
} from "../lib/compose-attachment-controller";

import type { OpenDraft } from "../lib/open-draft";
import { holdUpdates } from "../lib/pwa-update";
import { sessionFetch } from "../lib/session";
import { forgetDraftCopy } from "./useSaveDraft";

export type { DraftForAttachment };

/** With the waits between them, that is half a minute. */
const MAX_PENDING_RETRIES = 5;

const putFile = (
	uploadUrl: string,
	file: File,
	signal: AbortSignal,
): Promise<void> =>
	sessionFetch(uploadUrl, { method: "PUT", body: file, signal }).then(
		async (response) => {
			if (!response.ok) {
				const text = await response.text();
				const body = response.headers
					.get("content-type")
					?.includes("application/json")
					? JSON.parse(text)
					: { message: text };
				throw wrapHttpFailure(body, response.status);
			}
		},
	);

interface UseComposeAttachmentsOptions {
	ensureDraft: () => Promise<DraftForAttachment>;
	openDraft: OpenDraft;
	isDraftGone: (outboxMessageId: string) => Promise<boolean>;
}

/** The composer's side of `ComposeAttachmentController`, over the app's API. */
export const useComposeAttachments = ({
	ensureDraft,
	openDraft,
	isDraftGone,
}: UseComposeAttachmentsOptions) => {
	const queryClient = useQueryClient();
	const onSuccess = (
		_answer: unknown,
		{ path }: { path: { outboxMessageId: string } },
	) => forgetDraftCopy(queryClient, path.outboxMessageId);
	// Offline each of these fails at once and says so, as a save does. A save can
	// wait for them, so one that is paused would hold it up.
	const copyMutation = useMutation({
		...outboxDetailOperationsCopyOutboxAttachmentMutation(),
		networkMode: "always",
		// The server is getting the mail right now.
		retry: (failures, error) =>
			codedApiErrorBody(error)?.code === "message_text_pending" &&
			failures < MAX_PENDING_RETRIES,
		onSuccess,
	});
	const mintMutation = useMutation({
		...outboxDetailOperationsMintOutboxAttachmentMutation(),
		networkMode: "always",
		onSuccess,
	});
	const renewMutation = useMutation({
		...outboxAttachmentOperationsRenewOutboxAttachmentMutation(),
		networkMode: "always",
	});
	const completeMutation = useMutation({
		...outboxAttachmentOperationsCompleteOutboxAttachmentMutation(),
		networkMode: "always",
		onSuccess,
	});
	const updateMutation = useMutation({
		...outboxDetailOperationsUpdateOutboxMessageMutation(),
		networkMode: "always",
		onSuccess,
	});

	const transportRef = useRef<AttachmentTransport | null>(null);
	transportRef.current = {
		copy: (outboxMessageId, messageId, partPath) =>
			holdUpdates(() =>
				copyMutation.mutateAsync({
					path: { outboxMessageId },
					body: { messageId, partPath },
				}),
			),
		mint: (outboxMessageId, file) =>
			mintMutation.mutateAsync({
				path: { outboxMessageId },
				body: {
					filename: file.name,
					contentType: file.type || "application/octet-stream",
					sizeBytes: file.size,
				},
			}),
		renew: (outboxMessageId, outboxAttachmentId, signal) =>
			renewMutation.mutateAsync({
				path: { outboxMessageId, outboxAttachmentId },
				signal,
			}),
		put: putFile,
		complete: (outboxMessageId, outboxAttachmentId) =>
			completeMutation
				.mutateAsync({ path: { outboxMessageId, outboxAttachmentId } })
				.then((attachment) => ({ contentUrl: attachment.contentUrl })),
		keep: (outboxMessageId, attachmentIds) =>
			updateMutation
				.mutateAsync({
					path: { outboxMessageId },
					body: { attachmentIds },
				})
				.then(() => undefined),
	};
	const ensureDraftRef = useRef(ensureDraft);
	ensureDraftRef.current = ensureDraft;
	const openDraftRef = useRef(openDraft);
	openDraftRef.current = openDraft;
	const isDraftGoneRef = useRef(isDraftGone);
	isDraftGoneRef.current = isDraftGone;

	const [controller] = useState(
		() =>
			new ComposeAttachmentController({
				transport: () => {
					const transport = transportRef.current;
					if (!transport) throw new Error("attachment transport not ready");
					return transport;
				},
				ensureDraft: () => ensureDraftRef.current(),
				openDraft: () => openDraftRef.current,
				isDraftGone: (id) => isDraftGoneRef.current(id),
			}),
	);

	const items = useSyncExternalStore(
		controller.subscribe,
		controller.getSnapshot,
		controller.getSnapshot,
	);

	return {
		items,
		attach: controller.attach,
		bring: controller.bring,
		hasAll: controller.hasAll,
		addAll: controller.addAll,
		refused: controller.refused(),
		leaveOutRefused: controller.leaveOutRefused,
		retry: controller.retry,
		remove: controller.remove,
		load: controller.load,
		reset: controller.reset,
		owns: controller.owns,
		isLoaded: controller.isLoaded,
		refreshLinks: controller.refreshLinks,
		storedContent: controller.storedContent,
		onRemoved: controller.onRemoved,
		isBusy: controller.isBusy(),
		blockingReason: controller.blockingReason(),
	};
};
