import {
	commitOffline,
	currentPartition,
	OFFLINE_FORMAT,
	offlineRecord,
	PARTITION_HEADER,
	type Partition,
	storageLock,
	writeOfflineRecord,
} from "../../src/lib/offline-store";

/** The verified partition a tab sends with each reading GET it wants kept. */
export type Binding = Omit<Partition, "format">;
export const BINDING_HEADER = "x-remit-binding";

const READING_PATH =
	/\/(?:accounts\/[^/]+\/mailboxes|messages\/[^/]+|threads\/[^/]+\/messages|mailboxes\/[^/]+\/threads(?:\/search)?|threads)$/;

/** A same-origin reading GET that carries a binding; every other request passes through. */
export const readingBinding = (
	request: Request,
	origin: string,
): Binding | undefined => {
	const url = new URL(request.url);
	const header = request.headers.get(BINDING_HEADER);
	if (
		!header ||
		request.method !== "GET" ||
		url.origin !== origin ||
		!READING_PATH.test(url.pathname)
	)
		return undefined;
	const { key, generation, epoch }: Binding = JSON.parse(header);
	return { key, generation, epoch };
};

const partitionOf = (binding: Binding): Partition => ({
	...binding,
	format: OFFLINE_FORMAT,
});
const readingKey = (binding: Binding, url: string): string => {
	const { pathname, search } = new URL(url);
	return `api:${binding.generation}:${pathname}${search}`;
};
const stale = (): Response =>
	new Response(null, { status: 409, headers: { [BINDING_HEADER]: "stale" } });

type Reading = { body: string; type: string };

/** Reads the body outside the lock, then commits only if the binding survived. */
export async function saveReading(
	binding: Binding,
	url: string,
	response: Response,
): Promise<void> {
	const reading: Reading = {
		body: await response.text(),
		type: response.headers.get("content-type") ?? "",
	};
	await commitOffline(partitionOf(binding), () =>
		writeOfflineRecord(readingKey(binding, url), reading),
	);
}

/** A stored reading, `409 stale` once the binding was revoked, or undefined on a miss. */
export const readReading = (
	binding: Binding,
	url: string,
): Promise<Response | undefined> =>
	storageLock(async () => {
		if (!(await currentPartition(partitionOf(binding)))) return stale();
		const reading = await offlineRecord<Reading>(readingKey(binding, url));
		return (
			reading &&
			new Response(reading.body, {
				headers: {
					"content-type": reading.type,
					[PARTITION_HEADER]: binding.key,
				},
			})
		);
	});

/** Network first; storage answers only a transport failure. */
export async function respondBound(
	request: Request,
	binding: Binding,
	waitUntil: (work: Promise<unknown>) => void,
): Promise<Response> {
	let response: Response;
	try {
		response = await fetch(request);
	} catch (error) {
		const stored = await readReading(binding, request.url);
		if (!stored) throw error;
		return stored;
	}
	if (
		!(await currentPartition(partitionOf(binding))) ||
		(response.status === 200 &&
			response.headers.get(PARTITION_HEADER) !== binding.key)
	)
		return stale();
	if (
		response.status === 200 &&
		!response.redirected &&
		response.headers.get("content-type")?.split(";")[0].trim() ===
			"application/json"
	)
		waitUntil(saveReading(binding, request.url, response.clone()));
	return response;
}
