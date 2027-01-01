import assert from "node:assert/strict";
import { describe, it, type TestContext } from "node:test";
import { wrapHttpFailure } from "./api";
import {
	type AttachmentTransport,
	ComposeAttachmentController,
	type MintedAttachment,
} from "./compose-attachment-controller";
import { newOpenDraft } from "./open-draft";
import { canUpdate } from "./pwa-update";

const DRAFT = "draft-1";

interface Deferred<T> {
	promise: Promise<T>;
	resolve: (value: T) => void;
	reject: (error: unknown) => void;
}

const deferred = <T>(): Deferred<T> => {
	let resolve: (value: T) => void = () => {};
	let reject: (error: unknown) => void = () => {};
	const promise = new Promise<T>((res, rej) => {
		resolve = res;
		reject = rej;
	});
	return { promise, resolve, reject };
};

/** Has each wait pass at once, and answers with how long they were. */
const passWaits = (t: TestContext): number[] => {
	const waits: number[] = [];
	t.mock.method(globalThis, "setTimeout", (done: () => void, ms: number) => {
		waits.push(ms);
		setImmediate(done);
	});
	return waits;
};

const settle = () => new Promise((resolve) => setImmediate(resolve));

const stored = (id: string) => ({
	outboxAttachmentId: id,
	outboxMessageId: DRAFT,
	filename: `${id}.pdf`,
	contentType: "application/pdf",
	sizeBytes: 5,
	contentId: `${id}@test`,
	contentUrl: "",
	state: "Stored" as const,
});

/**
 * A server that answers each request only when the test says so, and remembers
 * what the draft holds the way `retainOnly` does: a keep list drops every
 * reservation it does not name.
 */
const createServer = () => {
	const mints = new Map<string, Deferred<MintedAttachment>>();
	const onDraft = new Set<string>();
	const put: string[] = [];
	const completed: string[] = [];
	const keeps: string[][] = [];
	let updatedAt = 1;
	let onRead = () => {};
	let keepFailure: Error | null = null;
	let keepGate: Promise<void> | null = null;

	const transport: AttachmentTransport = {
		copy: () => assert.fail("nothing is copied here"),
		mint: (_draft, file) => {
			const answer = deferred<MintedAttachment>();
			mints.set(file.name, answer);
			return answer.promise.then((minted) => {
				onDraft.add(minted.outboxAttachmentId);
				return minted;
			});
		},
		renew: async (_draft, id) => ({
			outboxAttachmentId: id,
			filename: "report.pdf",
			contentType: "application/octet-stream",
			contentId: `${id}@test`,
			uploadUrl: `https://upload.test/${id}/renewed`,
			uploadExpiresAt: Math.floor(Date.now() / 1000) + 900,
		}),
		put: async (uploadUrl, _file, signal) => {
			if (signal.aborted) throw new Error("aborted");
			put.push(uploadUrl);
		},
		complete: async (_draft, outboxAttachmentId) => {
			completed.push(outboxAttachmentId);
			return { contentUrl: `https://content.test/${outboxAttachmentId}` };
		},
		read: async () => {
			const answer = { attachments: [...onDraft].map(stored), updatedAt };
			onRead();
			return answer;
		},
		keep: async (_draft, attachmentIds, readAt) => {
			if (readAt !== updatedAt) throw wrapHttpFailure({}, 412);
			keeps.push(attachmentIds);
			if (keepGate) await keepGate;
			if (keepFailure) throw keepFailure;
			for (const id of [...onDraft]) {
				if (!attachmentIds.includes(id)) onDraft.delete(id);
			}
		},
	};

	const refuseMint = (filename: string, error: unknown) => {
		const answer = mints.get(filename);
		if (!answer) throw new Error(`no reservation asked for ${filename}`);
		answer.reject(error);
	};

	const answerMint = (
		filename: string,
		outboxAttachmentId: string,
		uploadExpiresAt = Math.floor(Date.now() / 1000) + 900,
	) => {
		const answer = mints.get(filename);
		if (!answer) throw new Error(`no reservation asked for ${filename}`);
		answer.resolve({
			outboxAttachmentId,
			filename,
			contentType: "application/octet-stream",
			contentId: `${outboxAttachmentId}@test`,
			uploadUrl: `https://upload.test/${outboxAttachmentId}`,
			uploadExpiresAt,
		});
	};

	return {
		transport,
		answerMint,
		refuseMint,
		onDraft,
		/** Another device adds a file: now, or right after each of the next reads. */
		addElsewhere: (id: string) => {
			onDraft.add(id);
			updatedAt += 1;
		},
		afterRead: (happens: () => void) => {
			onRead = happens;
		},
		put,
		completed,
		keeps,
		failKeeps: (error: Error | null) => {
			keepFailure = error;
		},
		holdKeeps: () => {
			const gate = deferred<void>();
			keepGate = gate.promise;
			return () => {
				keepGate = null;
				gate.resolve();
			};
		},
	};
};

const file = (name: string) => new File(["bytes"], name);

const setup = () => {
	const server = createServer();
	const draft = newOpenDraft(DRAFT);
	const controller = new ComposeAttachmentController({
		transport: () => server.transport,
		ensureDraft: () =>
			draft.writes.then(() => ({ outcome: "ready", outboxMessageId: DRAFT })),
		openDraft: () => draft,
		isDraftGone: () => assert.fail("nothing is copied here"),
	});
	return { server, controller, draft };
};

const rowFor = (controller: ComposeAttachmentController, filename: string) =>
	controller.getSnapshot().find((item) => item.filename === filename);

describe("ComposeAttachmentController", () => {
	it("renews a reservation close to expiry before starting the PUT", async () => {
		const { server, controller } = setup();
		const attaching = controller.attach([file("report.pdf")]);
		await settle();
		server.answerMint(
			"report.pdf",
			"att-1",
			Math.floor(Date.now() / 1000) + 30,
		);
		await attaching;
		assert.deepEqual(server.put, ["https://upload.test/att-1/renewed"]);
		assert.deepEqual(server.completed, ["att-1"]);
	});

	it("preserves an active upload when a draft response lists its pending reservation", async () => {
		const { server, controller } = setup();
		const bytes = deferred<void>();
		server.transport.put = () => bytes.promise;
		const attaching = controller.attach([file("report.pdf")]);
		await settle();
		server.answerMint("report.pdf", "att-1");
		await settle();
		controller.load([
			{
				outboxAttachmentId: "att-1",
				outboxMessageId: DRAFT,
				filename: "report.pdf",
				contentType: "application/pdf",
				sizeBytes: 5,
				contentId: "att-1@test",
				contentUrl: "",
				state: "Pending",
			},
		]);
		assert.equal(rowFor(controller, "report.pdf")?.state.status, "uploading");
		bytes.resolve();
		await attaching;
		assert.equal(rowFor(controller, "report.pdf")?.state.status, "attached");
	});

	it("has an app update wait for an upload whose draft is closed", async () => {
		const { server, controller } = setup();
		const bytes = deferred<void>();
		server.transport.put = () => bytes.promise;
		const attaching = controller.attach([file("report.pdf")]);
		await settle();
		server.answerMint("report.pdf", "att-1");
		await settle();
		const next = newOpenDraft("draft-2");
		controller.deps = { ...controller.deps, openDraft: () => next };
		controller.reset();
		const couldUpdate = canUpdate();
		// Before any assertion: the timer of an open upload keeps the process alive.
		bytes.resolve();
		await attaching;
		assert.equal(couldUpdate, false);
		assert.deepEqual(server.completed, ["att-1"]);
		assert.equal(canUpdate(), true);
	});

	it("renews a slow upload before expiry without restarting its PUT", async (t) => {
		t.mock.timers.enable({
			apis: ["Date", "setTimeout"],
			now: 1_800_000_000_000,
		});
		const { server, controller } = setup();
		const bytes = deferred<void>();
		let renewals = 0;
		let puts = 0;
		server.transport.put = async () => {
			puts += 1;
			await bytes.promise;
		};
		const renew = server.transport.renew;
		server.transport.renew = async (draft, id) => {
			assert.equal(draft, DRAFT);
			assert.equal(id, "att-1");
			renewals += 1;
			return renew(draft, id);
		};
		const attaching = controller.attach([file("report.pdf")]);
		await settle();
		server.answerMint("report.pdf", "att-1");
		await settle();
		t.mock.timers.tick(840_000);
		await settle();
		assert.equal(renewals, 1);
		assert.equal(puts, 1);
		bytes.resolve();
		await attaching;
		t.mock.timers.tick(900_000);
		await settle();
		assert.equal(renewals, 1, "no renewal after completion");
		assert.equal(rowFor(controller, "report.pdf")?.state.status, "attached");
	});

	for (const rejectionFirst of [false, true]) {
		it(`completes a successful PUT when maintenance rejects ${rejectionFirst ? "before" : "after"} it`, async (t) => {
			t.mock.timers.enable({
				apis: ["Date", "setTimeout"],
				now: 1_800_000_000_000,
			});
			const { server, controller } = setup();
			const bytes = deferred<void>();
			const renewal = deferred<MintedAttachment>();
			let renewalSignal: AbortSignal | undefined;
			let renewals = 0;
			server.transport.put = () => bytes.promise;
			server.transport.renew = (_draft, _id, signal) => {
				renewals += 1;
				renewalSignal = signal;
				return renewal.promise;
			};
			const attaching = controller.attach([file("report.pdf")]);
			await settle();
			server.answerMint("report.pdf", "att-1");
			await settle();
			t.mock.timers.tick(840_000);
			await settle();
			assert.equal(renewals, 1);
			if (rejectionFirst) {
				renewal.reject(new Error("Maintenance refused"));
				await settle();
				assert.equal(
					rowFor(controller, "report.pdf")?.state.status,
					"uploading",
				);
			}
			bytes.resolve();
			await settle();
			assert.equal(rowFor(controller, "report.pdf")?.state.status, "attached");
			assert.deepEqual(server.completed, ["att-1"]);
			assert.equal(renewalSignal?.aborted, true);
			if (!rejectionFirst) renewal.reject(new Error("Maintenance refused"));
			await attaching;
			t.mock.timers.tick(900_000);
			await settle();
			assert.equal(renewals, 1);
			assert.equal(rowFor(controller, "report.pdf")?.state.status, "attached");
		});
	}

	for (const status of [403, 409]) {
		it(`renews a ${status} PUT and uploads the retained File to the fresh URL`, async () => {
			const { server, controller } = setup();
			const retained = file("report.pdf");
			const urls: string[] = [];
			server.transport.put = async (url, uploaded) => {
				assert.equal(uploaded, retained);
				urls.push(url);
				if (urls.length === 1)
					throw wrapHttpFailure(
						{ message: "Provider refused the upload" },
						status,
					);
			};
			const attaching = controller.attach([retained]);
			await settle();
			server.answerMint("report.pdf", "att-1");
			await attaching;
			assert.deepEqual(urls, [
				"https://upload.test/att-1",
				"https://upload.test/att-1/renewed",
			]);
			assert.deepEqual(server.completed, ["att-1"]);
			assert.equal(rowFor(controller, "report.pdf")?.state.status, "attached");
		});
	}

	it("shows a renewal refusal and retains the File for Retry", async () => {
		const { server, controller } = setup();
		const retained = file("report.pdf");
		server.transport.put = async () => {
			throw wrapHttpFailure({ message: "Upload refused" }, 403);
		};
		server.transport.renew = async () => {
			throw new Error("Reservation could not be renewed");
		};
		const attaching = controller.attach([retained]);
		await settle();
		server.answerMint("report.pdf", "att-1");
		await attaching;
		const row = rowFor(controller, "report.pdf");
		assert.equal(row?.state.status, "failed");
		assert.match(
			row?.state.status === "failed" ? row.state.reason : "",
			/Reservation could not be renewed/,
		);
		server.transport.put = async (_url, uploaded) => {
			assert.equal(uploaded, retained);
		};
		const retrying = controller.retry(row?.key ?? "");
		await settle();
		server.answerMint("report.pdf", "att-2");
		await retrying;
		assert.equal(rowFor(controller, "report.pdf")?.state.status, "attached");
		assert.deepEqual(server.completed, ["att-2"]);
		assert.deepEqual(server.keeps, [[]]);
	});

	it("does not restart or complete an upload removed during renewal", async () => {
		const { server, controller } = setup();
		const renewal = deferred<MintedAttachment>();
		let puts = 0;
		server.transport.put = async () => {
			puts += 1;
			throw wrapHttpFailure({ message: "Upload refused" }, 403);
		};
		server.transport.renew = () => renewal.promise;
		const attaching = controller.attach([file("report.pdf")]);
		await settle();
		server.answerMint("report.pdf", "att-1");
		await settle();
		await controller.remove(controller.getSnapshot()[0].key);
		renewal.resolve({
			outboxAttachmentId: "att-1",
			filename: "report.pdf",
			contentType: "application/pdf",
			contentId: "att-1@test",
			uploadUrl: "https://upload.test/renewed",
			uploadExpiresAt: Math.floor(Date.now() / 1000) + 900,
		});
		await attaching;
		assert.equal(puts, 1);
		assert.deepEqual(server.completed, []);
		assert.deepEqual(server.keeps, [[]]);
		assert.equal(controller.getSnapshot().length, 0);
	});

	it("stops after a fresh URL also reports expiry", async () => {
		const { server, controller } = setup();
		let puts = 0;
		server.transport.put = async () => {
			puts += 1;
			throw wrapHttpFailure({ message: "Upload refused" }, 403);
		};
		const attaching = controller.attach([file("report.pdf")]);
		await settle();
		server.answerMint("report.pdf", "att-1");
		await attaching;
		assert.equal(puts, 2);
		assert.equal(rowFor(controller, "report.pdf")?.state.status, "failed");
		assert.deepEqual(server.completed, []);
	});

	it("attaches a file through reserve, upload and confirm", async () => {
		const { server, controller } = setup();

		const attaching = controller.attach([file("report.pdf")]);
		await settle();
		server.answerMint("report.pdf", "att-1");
		await attaching;

		assert.deepEqual(rowFor(controller, "report.pdf")?.state, {
			status: "attached",
		});
		assert.deepEqual(server.put, ["https://upload.test/att-1"]);
		assert.deepEqual(server.completed, ["att-1"]);
		assert.equal(controller.blockingReason(), undefined);
	});

	it("hands the content-id to whoever attached the file once it is stored", async () => {
		const { server, controller } = setup();
		const stored: [string, string][] = [];
		const shot = file("shot.png");

		const attaching = controller.attach([shot], {
			stored: (attached, contentId) => {
				stored.push([attached.name, contentId]);
			},
			failed: () => {
				throw new Error("a stored file was reported failed");
			},
		});
		await settle();
		assert.deepEqual(stored, [], "named before the bytes were stored");
		server.answerMint("shot.png", "att-shot");
		await attaching;

		assert.deepEqual(stored, [["shot.png", "att-shot@test"]]);
		assert.deepEqual(controller.storedContent("att-shot@test"), {
			filename: "shot.png",
			contentType: "application/octet-stream",
			contentUrl: "https://content.test/att-shot",
		});
	});

	it("tells whoever attached a refused file that it did not land, and keeps the refusal on its row", async () => {
		const { server, controller } = setup();
		const failed: string[] = [];

		const attaching = controller.attach([file("huge.png")], {
			stored: () => {
				throw new Error("a refused file was reported stored");
			},
			failed: (attached) => {
				failed.push(attached.name);
			},
		});
		await settle();
		server.refuseMint("huge.png", {
			code: "attachment_rejected",
			reason: "FileTooLarge",
			message: '"huge.png" is 30.0 MB, over the 25.0 MB a message can carry.',
		});
		await attaching;

		assert.deepEqual(failed, ["huge.png"]);
		assert.deepEqual(rowFor(controller, "huge.png")?.state, {
			status: "failed",
			reason: '"huge.png" is 30.0 MB, over the 25.0 MB a message can carry.',
			retryable: false,
		});
	});

	it("takes a picture that lost its place off the draft when it is removed, also when its reservation came later", async () => {
		const { server, controller } = setup();
		const attaching = controller.attach([file("photo.png")], {
			stored: () => assert.fail("its editor is closed"),
			failed: () => assert.fail("its editor is closed"),
		});
		await settle();
		controller.losePlaces();
		server.answerMint("photo.png", "att-photo");
		await attaching;

		const row = rowFor(controller, "photo.png");
		assert.equal(row?.state.status, "failed");
		assert.deepEqual(server.put, []);
		await controller.remove(row?.key ?? "");
		assert.deepEqual([...server.onDraft], []);
	});

	it("does not offer to try a picture again that lost its place, whatever its reservation says", async () => {
		const { server, controller } = setup();
		const attaching = controller.attach([file("photo.png")], {
			stored: () => assert.fail("its editor is closed"),
			failed: () => assert.fail("its editor is closed"),
		});
		await settle();
		controller.losePlaces();
		server.refuseMint("photo.png", new Error("the connection dropped"));
		await attaching;

		assert.deepEqual(rowFor(controller, "photo.png")?.state, {
			status: "failed",
			reason:
				'"photo.png" did not finish uploading. Remove it and attach it again.',
			retryable: false,
		});
	});

	it("names the content-id of a file once the server has dropped it", async () => {
		const { server, controller } = setup();
		const removed: string[] = [];
		controller.onRemoved((contentId) => removed.push(contentId));

		const attaching = controller.attach([file("shot.png")]);
		await settle();
		server.answerMint("shot.png", "att-shot");
		await attaching;
		await controller.remove(controller.getSnapshot()[0].key);

		assert.deepEqual(removed, ["att-shot@test"]);
		assert.equal(controller.owns("att-shot@test"), false);
	});

	it("keeps a file attached while the draft it joins was still loading", async () => {
		const { server, controller } = setup();

		const attaching = controller.attach([file("minutes.pdf")]);
		await settle();
		controller.load([
			{
				outboxAttachmentId: "att-earlier",
				outboxMessageId: DRAFT,
				filename: "agenda.pdf",
				contentType: "application/pdf",
				sizeBytes: 5,
				state: "Stored",
				contentId: "att-earlier@remit",
				contentUrl: "https://content.test/att-earlier",
			},
		]);
		server.answerMint("minutes.pdf", "att-minutes");
		await attaching;

		assert.deepEqual(
			controller
				.getSnapshot()
				.map((item) => [item.filename, item.state.status]),
			[
				["agenda.pdf", "attached"],
				["minutes.pdf", "attached"],
			],
		);
	});

	it("takes a file removed while its reservation is out off the draft, and never uploads it", async () => {
		const { server, controller } = setup();

		const attaching = controller.attach([file("payroll.xlsx")]);
		await settle();
		const removing = controller.remove(controller.getSnapshot()[0].key);
		assert.equal(controller.getSnapshot().length, 0, "the row goes at once");

		server.answerMint("payroll.xlsx", "att-payroll");
		await Promise.all([attaching, removing]);

		assert.deepEqual(server.put, [], "nothing was uploaded");
		assert.deepEqual(server.completed, [], "nothing was confirmed");
		assert.deepEqual(server.keeps, [[]], "the draft was told it keeps nothing");
		assert.equal(server.onDraft.has("att-payroll"), false);
		assert.equal(controller.blockingReason(), undefined);
	});

	it("keeps a file whose reservation is still out when another one is removed", async () => {
		const { server, controller } = setup();

		const first = controller.attach([file("first.pdf")]);
		await settle();
		server.answerMint("first.pdf", "att-first");
		await first;

		const second = controller.attach([file("second.pdf")]);
		await settle();
		const removing = controller.remove(
			rowFor(controller, "first.pdf")?.key ?? "",
		);
		await settle();
		assert.deepEqual(
			server.keeps,
			[],
			"the keep list waits for the reservation",
		);

		server.answerMint("second.pdf", "att-second");
		await Promise.all([second, removing]);

		assert.deepEqual(server.keeps, [["att-second"]]);
		assert.equal(server.onDraft.has("att-second"), true);
		assert.equal(server.onDraft.has("att-first"), false);
		assert.deepEqual(rowFor(controller, "second.pdf")?.state, {
			status: "attached",
		});
	});

	it("puts a file back, marked, when the server would not remove it", async () => {
		const { server, controller } = setup();

		const attaching = controller.attach([file("contract.pdf")]);
		await settle();
		server.answerMint("contract.pdf", "att-contract");
		await attaching;

		server.failKeeps(new Error("the server answered 500"));
		await controller.remove(controller.getSnapshot()[0].key);

		const row = rowFor(controller, "contract.pdf");
		assert.equal(row?.state.status, "failed");
		assert.match(
			row?.state.status === "failed" ? row.state.reason : "",
			/"contract\.pdf" could not be removed: the server answered 500\. It may still be on the draft/,
		);
		assert.match(
			controller.blockingReason() ?? "",
			/"contract\.pdf" is not attached/,
		);

		server.failKeeps(null);
		await controller.remove(controller.getSnapshot()[0].key);
		assert.deepEqual(server.keeps.at(-1), []);
		assert.equal(controller.getSnapshot().length, 0);
	});

	it("keeps Send refused, naming the file, until the server has dropped it", async () => {
		const { server, controller } = setup();

		const attaching = controller.attach([file("payroll.xlsx")]);
		await settle();
		server.answerMint("payroll.xlsx", "att-payroll");
		await attaching;

		const release = server.holdKeeps();
		const removing = controller.remove(controller.getSnapshot()[0].key);
		await settle();
		assert.equal(controller.getSnapshot().length, 0, "the row goes at once");
		assert.equal(controller.blockingReason(), 'Removing "payroll.xlsx"…');

		release();
		await removing;
		assert.equal(controller.blockingReason(), undefined);
		assert.equal(server.onDraft.has("att-payroll"), false);
	});

	it("blocks sending while a file uploads, naming it", async () => {
		const { server, controller } = setup();

		const attaching = controller.attach([file("minutes.docx")]);
		await settle();
		assert.equal(
			controller.blockingReason(),
			'"minutes.docx" is still uploading.',
		);

		server.answerMint("minutes.docx", "att-minutes");
		await attaching;
		assert.equal(controller.blockingReason(), undefined);
	});

	it("leaves a file alone that another device added since the draft was read", async () => {
		const { server, controller } = setup();
		server.onDraft.add("here").add("dropped");
		controller.load(["here", "dropped"].map(stored));
		server.addElsewhere("elsewhere");

		await controller.remove("dropped");

		assert.deepEqual([...server.onDraft], ["here", "elsewhere"]);
	});

	it("leaves a file alone that another device adds while one is removed", async (t) => {
		passWaits(t);
		const { server, controller } = setup();
		server.onDraft.add("dropped");
		controller.load([stored("dropped")]);
		const added = ["first", "second"];
		server.afterRead(() => {
			const next = added.shift();
			if (next) server.addElsewhere(next);
		});

		await controller.remove("dropped");

		assert.deepEqual([...server.onDraft], ["first", "second"]);
		assert.deepEqual(controller.getSnapshot(), []);
	});

	it("gives up a removal after five tries while the draft keeps changing", async (t) => {
		const waits = passWaits(t);
		const { server, controller, draft } = setup();
		server.onDraft.add("contract");
		controller.load([stored("contract")]);
		let reads = 0;
		server.afterRead(() => {
			reads += 1;
			server.addElsewhere(`elsewhere-${reads}`);
		});

		await controller.remove("contract");

		assert.equal(reads, 5);
		assert.deepEqual(waits, [250, 500, 1000, 2000]);
		assert.deepEqual(server.keeps, []);
		assert.equal(rowFor(controller, "contract.pdf")?.state.status, "failed");
		await draft.writes;

		server.afterRead(() => {});
		await controller.remove("contract");
		assert.equal(server.onDraft.has("contract"), false);
		assert.equal(controller.blockingReason(), undefined);
	});

	for (const request of ["read", "keep"] as const) {
		it(`gives up a removal when its ${request} gets no answer`, async (t) => {
			const deadline = new AbortController();
			const limits: number[] = [];
			t.mock.method(AbortSignal, "timeout", (ms: number) => {
				limits.push(ms);
				return deadline.signal;
			});
			const { server, controller, draft } = setup();
			server.onDraft.add("contract");
			controller.load([stored("contract")]);
			const unanswered = (signal: AbortSignal) =>
				new Promise<never>((_resolve, reject) => {
					signal.addEventListener("abort", () => reject(signal.reason));
				});
			if (request === "read")
				server.transport.read = (_draft, signal) => unanswered(signal);
			else
				server.transport.keep = (_draft, _ids, _readAt, signal) =>
					unanswered(signal);

			const removing = controller.remove("contract");
			await settle();
			assert.equal(controller.blockingReason(), 'Removing "contract.pdf"…');
			deadline.abort();
			await removing;

			assert.deepEqual(limits, [10_000]);
			assert.deepEqual(rowFor(controller, "contract.pdf")?.state, {
				status: "failed",
				reason:
					'"contract.pdf" could not be removed: it took too long. It may still be on the draft — remove it again.',
				retryable: false,
			});
			await draft.writes;
		});
	}

	it("takes files that are removed while another removal is under way off together", async () => {
		const { server, controller } = setup();
		const ids = ["first", "second", "third"];
		for (const id of ids) server.onDraft.add(id);
		controller.load(ids.map(stored));
		const release = server.holdKeeps();

		const first = controller.remove("first");
		await settle();
		const others = [controller.remove("second"), controller.remove("third")];
		release();
		await Promise.all([first, ...others]);

		assert.deepEqual(server.keeps, [["second", "third"], []]);
		assert.deepEqual([...server.onDraft], []);
	});

	it("leaves a file alone that another device added when an upload is tried again", async () => {
		const { server, controller } = setup();
		const { put } = server.transport;
		server.transport.put = () => Promise.reject(new Error("it dropped"));
		const attaching = controller.attach([file("report.pdf")]);
		await settle();
		server.answerMint("report.pdf", "att-1");
		await attaching;
		server.addElsewhere("elsewhere");

		server.transport.put = put;
		const again = controller.retry(controller.getSnapshot()[0].key);
		await settle();
		server.answerMint("report.pdf", "att-2");
		await again;

		assert.deepEqual([...server.onDraft], ["elsewhere", "att-2"]);
	});

	it("shows what the server has, with the file that is still uploading here", async () => {
		const { server, controller } = setup();
		const attached = controller.attach([file("removed-elsewhere.pdf")]);
		await settle();
		server.answerMint("removed-elsewhere.pdf", "att-gone");
		await attached;
		void controller.attach([file("slow.pdf")]);
		await settle();

		controller.load([stored("elsewhere")]);

		assert.deepEqual(
			controller
				.getSnapshot()
				.map(({ filename, state }) => [filename, state.status]),
			[
				["elsewhere.pdf", "attached"],
				["slow.pdf", "uploading"],
			],
		);
	});

	it("shows a file once when the draft is read before its reservation is answered", async () => {
		const { server, controller } = setup();
		const attaching = controller.attach([file("report.pdf")]);
		await settle();
		const states = () =>
			controller
				.getSnapshot()
				.map(({ filename, state }) => [filename, state.status]);

		controller.load([
			{ ...stored("report"), state: "Pending" },
			{ ...stored("left-by-another-device"), state: "Pending" },
		]);
		assert.deepEqual(states(), [["report.pdf", "uploading"]]);
		server.answerMint("report.pdf", "report");
		await attaching;

		assert.deepEqual(states(), [
			["report.pdf", "attached"],
			["left-by-another-device.pdf", "failed"],
		]);
	});

	it("keeps a file off that is removed before its reservation is answered, also when the draft was read with it", async () => {
		const { server, controller } = setup();
		const attaching = controller.attach([file("report.pdf")]);
		await settle();
		controller.load([{ ...stored("report"), state: "Pending" }]);

		const removing = controller.remove(controller.getSnapshot()[0].key);
		server.answerMint("report.pdf", "report");
		await Promise.all([attaching, removing]);

		assert.deepEqual(controller.getSnapshot(), []);
		assert.deepEqual([...server.onDraft], []);
	});

	it("keeps a file attached after the draft was opened again while a removal waits", async () => {
		const server = createServer();
		const first = newOpenDraft(DRAFT);
		let open = first;
		const controller = new ComposeAttachmentController({
			transport: () => server.transport,
			ensureDraft: async () => ({
				outcome: "ready",
				outboxMessageId: open.id ?? "",
			}),
			openDraft: () => open,
			isDraftGone: () => assert.fail("nothing is copied here"),
		});
		const onServer = ["kept", "dropped"].map(stored);
		server.onDraft.add("kept").add("dropped");
		controller.load(onServer);
		const leftUploading = controller.attach([file("slow.pdf")]);
		await settle();
		const removing = controller.remove("dropped");

		open = newOpenDraft("draft-2");
		controller.reset();
		assert.deepEqual(controller.getSnapshot(), []);
		open = first;
		controller.reset();
		controller.load(onServer);
		const attaching = controller.attach([file("late.pdf")]);
		await settle();
		server.answerMint("late.pdf", "att-late");
		server.answerMint("slow.pdf", "att-slow");
		await Promise.all([leftUploading, removing, attaching]);

		assert.deepEqual(server.keeps, [["kept", "att-late", "att-slow"]]);
		assert.deepEqual(
			controller.getSnapshot().map(({ filename }) => filename),
			["kept.pdf", "slow.pdf", "late.pdf"],
		);
		assert.equal(controller.blockingReason(), undefined);
	});
});

it("has the draft keep its id until a copy that is under way is answered", async () => {
	const { server } = setup();
	const copy = deferred<never>();
	const draft = newOpenDraft(DRAFT);
	draft.shownIn = 1;
	const controller = new ComposeAttachmentController({
		transport: () => ({ ...server.transport, copy: () => copy.promise }),
		ensureDraft: () => assert.fail("nothing is uploaded here"),
		openDraft: () => draft,
		isDraftGone: async () => false,
	});
	controller.bring("message-1", [
		{
			partPath: "2",
			filename: "plan.pdf",
			contentType: "application/pdf",
			sizeBytes: 5,
		},
	]);
	await settle();
	let mayMove = false;
	void draft.files.then(() => {
		mayMove = true;
	});
	await settle();
	assert.equal(mayMove, false);

	copy.reject(new Error("the connection dropped"));
	await settle();
	assert.equal(mayMove, true);
});

it("adds a file only after a removal that waited for the same save", async () => {
	const { controller, server, draft } = setup();
	const save = deferred<void>();
	void controller.attach([file("old.pdf")]);
	await settle();
	server.answerMint("old.pdf", "att-old");
	await settle();

	draft.writes = save.promise;
	const answerKeep = server.holdKeeps();
	void controller.attach([file("new.pdf")]);
	const [old] = controller.getSnapshot();
	void controller.remove(old?.key ?? "");
	save.resolve();
	await settle();
	assert.deepEqual(server.keeps, [[]]);
	assert.throws(() => server.answerMint("new.pdf", "att-new"));

	answerKeep();
	await settle();
	server.answerMint("new.pdf", "att-new");
	await settle();
	assert.deepEqual([...server.onDraft], ["att-new"]);
});
