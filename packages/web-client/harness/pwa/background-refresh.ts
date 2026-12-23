/// <reference lib="webworker" />
import { createClient } from "@remit/api-http-client/client/index.ts";
import {
	configOperationsGetConfig,
	messageOperationsDescribeMessage,
	threadOperationsListThreads,
} from "@remit/api-http-client/sdk.gen.ts";
import { REFRESH_TAG } from "../../src/lib/background-refresh";
import {
	describedText,
	type PickedBodyPart,
	pickRenderablePart,
} from "../../src/lib/message-body-source";
import {
	checkProvenance,
	commitOffline,
	downloadPart,
	isReadingRequest,
	offlineRecord,
	type Partition,
	type Refresh,
	requirePartition,
	storageLock,
} from "../../src/lib/offline-store";
import { checkSession, sessionFetch } from "../../src/lib/session";
import { admitReading, saveReading } from "./reading-store";

export async function refreshInBackground() {
	const { partition, refresh, off } = await storageLock(async () => ({
		partition: await offlineRecord<Partition>("partition"),
		refresh: await offlineRecord<Refresh>("refresh"),
		off: await offlineRecord<boolean>("refresh-off"),
	}));
	if (!partition || !refresh || off) return;
	const scope = globalThis as typeof globalThis & ServiceWorkerGlobalScope;
	const unregister = () =>
		scope.registration.periodicSync?.unregister(REFRESH_TAG);
	const session = await checkSession(refresh.sessionUrl);
	if (session?.partitionKey !== partition.key) {
		await unregister();
		return;
	}

	const client = createClient({
		baseUrl: refresh.apiUrl,
		throwOnError: true,
		fetch: async (input, init) => {
			const request = new Request(input, init);
			const response = await sessionFetch(request);
			if (response.status === 401) {
				await unregister();
				throw new Error(`Background refresh was refused (${response.status})`);
			}
			await requirePartition(partition);
			checkProvenance(response, partition);
			// The foreground's key: the same SDK request under the same binding.
			if (
				isReadingRequest(
					request.method,
					new URL(request.url),
					scope.location.origin,
				) &&
				admitReading(response)
			)
				await saveReading(partition, request.url, response.clone());
			return response;
		},
	});
	const options = { client, throwOnError: true } as const;
	const { data: config } = await configOperationsGetConfig(options);
	const bodies: PickedBodyPart[] = [];
	for (const account of config.accounts) {
		const mailboxId = account.folderAppointments.find(
			(a) => a.role === "Inbox",
		)?.mailboxId;
		if (!mailboxId) continue;
		const { data: page } = await threadOperationsListThreads({
			...options,
			path: { mailboxId },
			query: { order: "desc" },
		});
		for (const { messageId } of page.items) {
			const { data } = await messageOperationsDescribeMessage({
				...options,
				path: { messageId },
			});
			const body = pickRenderablePart(data.bodyParts);
			if (body && describedText(data, body) === undefined) bodies.push(body);
		}
	}
	const write = <T>(partition: Partition, work: () => Promise<T>) =>
		commitOffline(partition, async () => {
			if (await offlineRecord<boolean>("refresh-off"))
				throw new Error("Background refresh is off");
			return work();
		});
	for (const { contentUrl, kind } of bodies) {
		const { response, saved } = await downloadPart(
			partition,
			contentUrl,
			kind === "html" ? "text/html" : "text/plain",
			() => sessionFetch(contentUrl),
			{ commit: commitOffline, write },
		);
		await saved;
		if (response.status === 401) {
			await unregister();
			return;
		}
	}
}
