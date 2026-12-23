import {
	outboxAttachmentOperationsCompleteOutboxAttachmentMutation,
	outboxAttachmentOperationsRenewOutboxAttachmentMutation,
	outboxDetailOperationsMintOutboxAttachmentMutation,
	outboxDetailOperationsUpdateOutboxMessageMutation,
} from "@remit/api-http-client/@tanstack/react-query.gen.ts";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useRef, useState, useSyncExternalStore } from "react";
import { wrapHttpFailure } from "../lib/api";
import {
	type AttachmentTransport,
	ComposeAttachmentController,
	type DraftForAttachment,
} from "../lib/compose-attachment-controller";

import { sessionFetch } from "../lib/session";
import { forgetDraftCopy } from "./useSaveDraft";

export type { DraftForAttachment };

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
	draftSettled: () => Promise<string | undefined>;
}

/** The composer's side of `ComposeAttachmentController`, over the app's API. */
export const useComposeAttachments = ({
	ensureDraft,
	draftSettled,
}: UseComposeAttachmentsOptions) => {
	const queryClient = useQueryClient();
	const onSuccess = (
		_answer: unknown,
		{ path }: { path: { outboxMessageId: string } },
	) => forgetDraftCopy(queryClient, path.outboxMessageId);
	const mintMutation = useMutation({
		...outboxDetailOperationsMintOutboxAttachmentMutation(),
		onSuccess,
	});
	const renewMutation = useMutation({
		...outboxAttachmentOperationsRenewOutboxAttachmentMutation(),
	});
	const completeMutation = useMutation({
		...outboxAttachmentOperationsCompleteOutboxAttachmentMutation(),
		onSuccess,
	});
	const updateMutation = useMutation({
		...outboxDetailOperationsUpdateOutboxMessageMutation(),
		onSuccess,
	});

	const transportRef = useRef<AttachmentTransport | null>(null);
	transportRef.current = {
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
	const draftSettledRef = useRef(draftSettled);
	draftSettledRef.current = draftSettled;

	const [controller] = useState(
		() =>
			new ComposeAttachmentController({
				transport: () => {
					const transport = transportRef.current;
					if (!transport) throw new Error("attachment transport not ready");
					return transport;
				},
				ensureDraft: () => ensureDraftRef.current(),
				openDraftSettled: () => draftSettledRef.current,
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
