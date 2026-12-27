import assert from "node:assert/strict";
import { afterEach, describe, it } from "node:test";
import { QueryClient } from "@tanstack/react-query";
import { createElement } from "react";
import "../../lib/client";
import { __resetFatalError } from "../../lib/fatal-error";
import type { SignInProvider } from "../../lib/sign-in";
import { MICROSOFT, outlookEnded } from "../../mocks/story-frame/sign-in-world";
import { createDomHarness, type DomHarness } from "../../test-support/dom";
import {
	type HttpCall,
	type HttpMock,
	httpError,
	mockFetch,
} from "../../test-support/http";
import { StepWelcome } from "../onboarding/OnboardingWizard";
import { ConfigImportWizard } from "./ConfigImportWizard";

let harness: DomHarness | undefined;
let http: HttpMock | undefined;

afterEach(() => {
	harness?.close();
	harness = undefined;
	http?.restore();
	http = undefined;
	__resetFatalError();
});

const ACCOUNT_ID = "acct-imported";
const RETRIED_ACCOUNT_ID = "acct-retried";

const escalatingClient = (): QueryClient =>
	new QueryClient({
		defaultOptions: {
			queries: { retry: false },
			mutations: { retry: false },
		},
	});

/** The flat body the API emits, at the status it emits it with. */

const report = (overrides: Record<string, unknown> = {}) => ({
	valid: true,
	schemaVersion: 1,
	applied: false,
	items: [{ section: "accounts", key: "a@example.test", verdict: "created" }],
	errors: [],
	warnings: [],
	accountsNeedingCredentials: [],
	...overrides,
});

const importedAccount = (
	accountId = ACCOUNT_ID,
	email = "a@example.test",
): Record<string, unknown> => ({
	accountId,
	accountConfigId: "cfg-1",
	username: email,
	email,
	authType: "password",
	imapHost: "imap.example.test",
	imapPort: 993,
	imapTls: true,
	imapStartTls: false,
	smtpEnabled: false,
	smtpHost: "",
	smtpPort: 587,
	smtpTls: false,
	smtpStartTls: false,
	smtpUsername: "",
	isActive: false,
	// The server keeps saying this: only the imap worker clears it, on a
	// connection that has not happened yet.
	connectionState: "credentials_missing",
	createdAt: 0,
	updatedAt: 0,
	folderAppointments: [],
});

interface Backend {
	onTest?: () => unknown;
	onImport?: (call: HttpCall) => unknown;
	accounts?: Array<Record<string, unknown>>;
	/** What is there until the import is applied. */
	accountsBefore?: Array<Record<string, unknown>>;
	signInProviders?: SignInProvider[];
	/** Stands in for the first read after the import. */
	onReread?: () => Promise<Response>;
	onSave?: (call: HttpCall) => unknown;
}

const done: string[] = [];

const start = (backend: Backend = {}): DomHarness => {
	done.length = 0;
	let applied = false;
	let { onReread } = backend;
	http = mockFetch((call) => {
		if (call.path === "/config/import") {
			applied ||= call.body?.mode === "apply";
			return backend.onImport?.(call) ?? report();
		}
		if (call.path === "/config") {
			if (applied && onReread) {
				const answer = onReread();
				onReread = undefined;
				return answer;
			}
			const accounts = applied ? backend.accounts : backend.accountsBefore;
			return {
				accounts: accounts ?? [],
				signInProviders: backend.signInProviders ?? [],
				mailboxes: [],
			};
		}
		if (call.path.endsWith("/start")) {
			return { authorizationUrl: "http://localhost/#consent" };
		}
		if (call.path === "/accounts/test-connection") {
			return backend.onTest?.() ?? { imapSuccess: true, smtpSuccess: true };
		}
		if (call.path === `/accounts/${ACCOUNT_ID}`) {
			return backend.onSave?.(call) ?? {};
		}
		return {};
	});
	harness = createDomHarness({ queryClient: escalatingClient() });
	harness.renderApp(
		createElement(ConfigImportWizard, {
			onDone: (outcome: string) => done.push(outcome),
		}),
	);
	return harness;
};

/**
 * Hand the picker a file. jsdom has no `DataTransfer`, so the drop path cannot
 * be driven from here; the input behind "Choose file" is the same entry point
 * and takes a `files` list that only needs `item`.
 */
const pickFile = async (dom: DomHarness, name: string, text: string) => {
	const input = dom.query<HTMLInputElement>('input[type="file"]');
	assert.ok(input, "expected the file input");
	const file = new File([text], name, { type: "application/json" });
	Object.defineProperty(input, "files", {
		configurable: true,
		value: { 0: file, length: 1, item: (i: number) => (i === 0 ? file : null) },
	});
	dom.dispatch(input, new dom.window.Event("change", { bubbles: true }));
	await dom.flush();
	await dom.wait(10);
	await dom.flush();
};

const CONFIG = JSON.stringify({ kind: "reader.config", schemaVersion: 1 });

const checkButton = (dom: DomHarness): HTMLButtonElement =>
	dom.byText("button", "Check the file") as HTMLButtonElement;

/** Every way off the screen, and every button that would write again. */
const openControls = (dom: DomHarness): string[] =>
	dom
		.queryAll<HTMLButtonElement>("button")
		.filter((button) => !button.disabled)
		.map((button) => (button.textContent ?? "").trim())
		.filter((label) =>
			/Exit|File|another file|Import|Try the import/.test(label),
		);

describe("ConfigImportWizard — a file that cannot be sent", () => {
	it("keeps the check disabled and says why, for a file that is not JSON", async () => {
		const dom = start();
		await pickFile(dom, "photos.zip", "PKnot json");

		assert.match(dom.text(), /That file is not JSON/);
		assert.equal(checkButton(dom).disabled, true);
		// Nothing left the browser: the refusal happened before the request.
		assert.equal(http?.to("/config/import").length, 0);
	});

	it("arms the check only once a document has parsed", async () => {
		const dom = start();
		assert.equal(checkButton(dom).disabled, true);

		await pickFile(dom, "config.json", CONFIG);
		assert.equal(checkButton(dom).disabled, false);
	});
});

describe("ConfigImportWizard — an instance that is not empty", () => {
	it("folds the merge warning into the preview without writing", async () => {
		const dom = start();
		await pickFile(dom, "config.json", CONFIG);
		dom.click(checkButton(dom));
		await dom.flush();
		assert.match(
			dom.text(),
			/an account whose server changes may need its password again/,
		);
		assert.doesNotMatch(dom.text(), /Stop, keep this instance/);
		assert.deepEqual(done, []);
	});
});

const conflict = (code: string, message: string): Response =>
	new Response(JSON.stringify({ code, message }), {
		status: 409,
		headers: { "content-type": "application/json" },
	});

describe("ConfigImportWizard — retrying an import that stopped part-way", () => {
	const stopped = () =>
		report({
			applied: true,
			errors: [{ code: "import_write_failed", message: "the write stopped" }],
			accountsNeedingCredentials: [ACCOUNT_ID],
		});

	const retry = async (
		answer: () => unknown,
		accounts: Backend["accounts"] = [],
	) => {
		const answered = Promise.withResolvers<void>();
		let applies = 0;
		const dom = start({
			onImport: async (call) => {
				if (call.body?.mode !== "apply") return report();
				applies += 1;
				if (applies === 1) return stopped();
				await answered.promise;
				return answer();
			},
			accounts,
		});
		await pickFile(dom, "config.json", CONFIG);
		dom.click(checkButton(dom));
		await dom.waitFor(() => /Import 1 changes/.test(dom.text()));
		dom.click(dom.byText("button", "Import 1 changes"));
		await dom.waitFor(() => /Try the import again/.test(dom.text()));
		dom.click(dom.byText("button", "Try the import again"));
		await dom.waitFor(() => /Importing…/.test(dom.text()));
		return { dom, answer: answered.resolve };
	};

	it("holds every control until the server answers, then lists the accounts of both tries", async () => {
		const { dom, answer } = await retry(
			() =>
				report({
					applied: true,
					accountsNeedingCredentials: [RETRIED_ACCOUNT_ID],
				}),
			[
				importedAccount(),
				importedAccount(RETRIED_ACCOUNT_ID, "b@example.test"),
			],
		);
		assert.deepEqual(openControls(dom), []);

		answer();
		await dom.waitFor(() => openControls(dom).includes("Exit"));
		await dom.waitFor(() => /credentials needed/.test(dom.text()));
		assert.match(dom.text(), /a@example\.test/);
		assert.match(dom.text(), /b@example\.test/);
	});

	it("drops the first file's accounts once another file is picked", async () => {
		let applies = 0;
		const dom = start({
			onImport: (call) => {
				if (call.body?.mode !== "apply") return report();
				applies += 1;
				return applies === 1 ? stopped() : report({ applied: true });
			},
		});
		await pickFile(dom, "first.json", CONFIG);
		dom.click(checkButton(dom));
		await dom.waitFor(() => /Import 1 changes/.test(dom.text()));
		dom.click(dom.byText("button", "Import 1 changes"));
		await dom.waitFor(() => openControls(dom).includes("Try the import again"));
		dom.click(dom.byText("button", "Choose another file"));

		await pickFile(dom, "second.json", CONFIG);
		dom.click(checkButton(dom));
		await dom.waitFor(() => /Import 1 changes/.test(dom.text()));
		dom.click(dom.byText("button", "Import 1 changes"));
		await dom.waitFor(() => /Go to inbox/.test(dom.text()));
	});

	it("gives the controls back when the retry stops part-way too", async () => {
		const { dom, answer } = await retry(stopped);
		assert.deepEqual(openControls(dom), []);

		answer();
		await dom.waitFor(() => /Try the import again/.test(dom.text()));
		assert.ok(openControls(dom).includes("Exit"));
		assert.ok(openControls(dom).includes("Choose another file"));
	});

	for (const [name, refuse] of [
		["an error", () => httpError(500)],
		["another conflict", () => conflict("config_not_empty", "not empty")],
	] as const) {
		it(`gives the controls back when the server answers with ${name}`, async () => {
			const { dom, answer } = await retry(refuse);
			assert.deepEqual(openControls(dom), []);

			answer();
			await dom.waitFor(() => openControls(dom).includes("Exit"));
			assert.match(dom.text(), /Some or all of the file may have been written/);
			assert.doesNotMatch(dom.text(), /nothing (was written|has been sent)/);
			assert.equal(checkButton(dom).disabled, false);
			dom.click(dom.byText("button", "Exit"));
			assert.deepEqual(done, ["imported"]);
		});
	}
});

describe("ConfigImportWizard — the credentials the file does not carry", () => {
	const applied = () => {
		let call = 0;
		return () => {
			call += 1;
			return call === 1
				? report({ accountsNeedingCredentials: [ACCOUNT_ID] })
				: report({
						applied: true,
						accountsNeedingCredentials: [ACCOUNT_ID],
						importId: "imp-1",
					});
		};
	};

	it("offers no way out while the import is being written", async () => {
		const written = Promise.withResolvers<void>();
		const answer = applied();
		const dom = start({
			onImport: async (call) => {
				if (call.body?.mode === "apply") await written.promise;
				return answer();
			},
			accounts: [importedAccount()],
		});
		await pickFile(dom, "config.json", CONFIG);
		dom.click(checkButton(dom));
		await dom.waitFor(() => /Import 1 changes/.test(dom.text()));
		dom.click(dom.byText("button", "Import 1 changes"));
		await dom.waitFor(() => /Importing…/.test(dom.text()));

		assert.deepEqual(openControls(dom), []);

		written.resolve();
		await dom.waitFor(() => /These accounts need credentials/.test(dom.text()));
	});

	const landAccounts = async (dom: DomHarness): Promise<void> => {
		await pickFile(dom, "config.json", CONFIG);
		dom.click(checkButton(dom));
		await dom.flush();
		dom.click(dom.byText("button", "Import 1 changes"));
		await dom.flush();
		await dom.wait(20);
		await dom.flush();
	};

	it("marks the account ready once its password is verified and stored", async () => {
		const dom = start({
			onImport: applied(),
			accounts: [importedAccount()],
		});
		await landAccounts(dom);

		assert.match(dom.text(), /These accounts need credentials/);
		assert.match(dom.text(), /credentials needed/);

		dom.click(dom.byText("button", "Enter password"));
		await dom.flush();
		const password = dom.query<HTMLInputElement>("#credentials-password");
		assert.ok(password, "expected the password field");
		dom.type(password, "mailbox-password");
		dom.click(dom.byText("button", "Test and continue"));
		await dom.flush();
		// The test step stages IMAP then SMTP before it settles, then hands over.
		await dom.wait(500);
		await dom.flush();
		await dom.wait(900);
		await dom.flush();

		const [stored] = http?.to(`/accounts/${ACCOUNT_ID}`) ?? [];
		assert.ok(stored, "expected the password to be stored on the account");
		assert.equal(stored.body?.password, "mailbox-password");

		// GET /config still says `credentials_missing`, and the row is green
		// anyway: this wizard verified the credential itself.
		assert.match(dom.text(), /These accounts need credentials/);
		assert.match(dom.text(), /ready/);
		assert.doesNotMatch(dom.text(), /credentials needed/);
	});

	const outlook = outlookEnded({ accountId: ACCOUNT_ID });

	it("signs an Outlook account in through its provider, and sees that it ended well", async () => {
		const accounts: Array<Record<string, unknown>> = [{ ...outlook }];
		const dom = start({
			onImport: applied(),
			accounts,
			signInProviders: [MICROSOFT],
		});
		await landAccounts(dom);
		dom.click(dom.byText("button", "Reconnect"));
		assert.match(dom.text(), /At Microsoft:/);
		const signIn = dom
			.queryAll("button")
			.filter((node) => node.textContent === "Sign in with Microsoft")
			.at(-1);
		assert.ok(signIn);
		dom.click(signIn);
		await dom.waitFor(
			() => dom.window.location.hash === "#consent",
			"the way to Microsoft",
		);
		assert.deepEqual(http?.to("/oauth/microsoft/start")[0]?.body, {
			email: outlook.email,
			services: ["Mail"],
			accountId: ACCOUNT_ID,
		});

		accounts[0] = {
			...outlook,
			signIn: { ...outlook.signIn, state: "Active", grantedServices: ["Mail"] },
		};
		const restored = new Event("pageshow");
		Object.defineProperty(restored, "persisted", { value: true });
		dom.dispatch(dom.window, restored);
		await dom.waitFor(() => /All accounts connected/.test(dom.text()));
	});

	it("sends nobody to a provider that this Remit doesn't offer", async () => {
		const dom = start({ onImport: applied(), accounts: [{ ...outlook }] });
		await landAccounts(dom);
		assert.match(
			dom.text(),
			/Nobody can sign in with Microsoft on this Remit yet\./,
		);
		assert.doesNotMatch(dom.text(), /Reconnect/);
	});

	it("calls no account connected until they are read, and reads them again on request", async () => {
		const read = Promise.withResolvers<Response>();
		const dom = start({
			onImport: applied(),
			accounts: [importedAccount()],
			onReread: () => read.promise,
		});
		await landAccounts(dom);
		assert.match(dom.text(), /Loading the accounts…/);
		assert.match(dom.text(), /Finish later/);
		assert.doesNotMatch(dom.text(), /All accounts connected|can sync\./);

		read.reject(new TypeError("Failed to fetch"));
		await dom.waitFor(() => /Couldn't load accounts/.test(dom.text()));
		assert.doesNotMatch(dom.text(), /All accounts connected|can sync\./);

		dom.click(dom.byText("button", "Retry"));
		await dom.waitFor(() => /credentials needed/.test(dom.text()));
	});

	const sender = {
		...importedAccount(),
		smtpEnabled: true,
		smtpHost: "smtp.example.test",
		smtpUsername: "sender@example.test",
	};

	const type = (dom: DomHarness, id: string, value: string) => {
		const input = dom.query<HTMLInputElement>(id);
		assert.ok(input, `expected ${id}`);
		dom.type(input, value);
	};

	const openPassword = async (backend: Backend): Promise<DomHarness> => {
		const dom = start({ onImport: applied(), ...backend });
		await landAccounts(dom);
		dom.click(dom.byText("button", "Enter password"));
		await dom.flush();
		type(dom, "#credentials-password", "mailbox-password");
		return dom;
	};

	const saves = () => http?.to(`/accounts/${ACCOUNT_ID}`) ?? [];
	const tests = () => http?.to("/accounts/test-connection") ?? [];

	for (const smtpEnabled of [true, false]) {
		it(`asks for the password for sending too, and stores both, when that has its own login and is turned ${smtpEnabled ? "on" : "off"}`, async () => {
			const dom = await openPassword({
				accounts: [{ ...sender, smtpEnabled }],
			});
			assert.equal(/account sends mail as/.test(dom.text()), smtpEnabled);
			assert.equal(/Sending is turned off/.test(dom.text()), !smtpEnabled);
			dom.click(dom.byText("button", "Test and continue"));
			assert.match(dom.text(), /Enter your username and both passwords/);
			type(dom, "#credentials-smtp-password", "sending-password");
			dom.click(dom.byText("button", "Test and continue"));
			await dom.waitFor(() => saves().length > 0);

			const [tested] = tests();
			assert.equal(tested?.body?.smtpHost, smtpEnabled ? sender.smtpHost : "");
			assert.equal(tested?.body?.smtpUsername, "sender@example.test");
			assert.equal(tested?.body?.smtpPassword, "sending-password");
			assert.deepEqual(saves()[0]?.body, {
				password: "mailbox-password",
				smtpPassword: "sending-password",
				isActive: true,
			});
		});
	}

	it("doesn't mark sending as tested while it is turned off", async () => {
		const dom = await openPassword({
			accounts: [{ ...sender, smtpEnabled: false }],
		});
		type(dom, "#credentials-smtp-password", "sending-password");
		dom.click(dom.byText("button", "Test and continue"));
		await dom.waitFor(() => /Connection verified/.test(dom.text()));

		assert.match(dom.text(), /Not tested: sending is turned off/);
		assert.equal(dom.queryAll(".bg-success").length, 1);
	});

	it("doesn't mark sending as tested when no server is set up for it", async () => {
		const dom = await openPassword({ accounts: [importedAccount()] });
		dom.click(dom.byText("button", "Test and continue"));
		await dom.waitFor(() => /Connection verified/.test(dom.text()));

		assert.match(dom.text(), /Not set up/);
		assert.equal(dom.queryAll(".bg-success").length, 1);
	});

	it("blames no mail server when the test gets no answer", async () => {
		const dom = await openPassword({
			accounts: [importedAccount()],
			onTest: () => Promise.reject(new TypeError("Failed to fetch")),
		});
		dom.click(dom.byText("button", "Test and continue"));
		await dom.waitFor(() =>
			/Check your internet connection and try again/.test(dom.text()),
		);
		assert.doesNotMatch(dom.text(), /Failed to fetch/);
		assert.equal(dom.queryAll(".bg-destructive").length, 0);
		assert.equal(dom.queryAll(".bg-success").length, 0);
	});

	it("keeps both passwords when they can't be saved", async () => {
		const dom = await openPassword({
			accounts: [sender],
			onSave: () => Promise.reject(new TypeError("Failed to fetch")),
		});
		type(dom, "#credentials-smtp-password", "sending-password");
		dom.click(dom.byText("button", "Test and continue"));
		await dom.waitFor(() =>
			/Check your internet connection and try again/.test(dom.text()),
		);
		assert.doesNotMatch(dom.text(), /Failed to fetch/);
		const typed = (id: string) => dom.query<HTMLInputElement>(id)?.value;
		assert.equal(typed("#credentials-password"), "mailbox-password");
		assert.equal(typed("#credentials-smtp-password"), "sending-password");
	});

	const movedFrom = (before: Record<string, unknown>): Backend => ({
		accountsBefore: [{ ...sender, imapHost: "old.example.test", ...before }],
		accounts: [sender],
	});

	it("asks for one password when only the server for reading mail changed", async () => {
		const dom = await openPassword(movedFrom({}));
		assert.equal(dom.query("#credentials-smtp-password"), null);
		dom.click(dom.byText("button", "Test and continue"));
		await dom.waitFor(() =>
			/Not tested: its password stays the same/.test(dom.text()),
		);
		await dom.waitFor(() => saves().length > 0);

		assert.equal(tests()[0]?.body?.smtpHost, "");
		assert.deepEqual(saves()[0]?.body, {
			password: "mailbox-password",
			isActive: true,
		});
	});

	for (const before of [
		{ smtpHost: "old.example.test" },
		{ smtpPort: 465 },
		{ smtpTls: true },
		{ smtpUsername: "" },
	]) {
		it(`asks for both when sending had ${JSON.stringify(before)}`, async () => {
			const dom = await openPassword(movedFrom(before));
			assert.ok(dom.query("#credentials-smtp-password"));
		});
	}

	it("asks for the password for sending once the server says it has none", async () => {
		const refusal = "Enter the password of sender. Nothing was saved.";
		const dom = await openPassword({
			...movedFrom({}),
			onSave: (call) =>
				call.body?.smtpPassword
					? {}
					: new Response(
							JSON.stringify({
								status: 400,
								code: "account_password_required",
								message: refusal,
							}),
							{ status: 400 },
						),
		});
		dom.click(dom.byText("button", "Test and continue"));
		await dom.waitFor(() => dom.query("#credentials-smtp-password") !== null);
		assert.ok(dom.text().includes(refusal));

		type(dom, "#credentials-smtp-password", "sending-password");
		dom.click(dom.byText("button", "Test and continue"));
		await dom.waitFor(() => saves().length > 1);
		assert.equal(saves()[1]?.body?.password, "mailbox-password");
		assert.equal(saves()[1]?.body?.smtpPassword, "sending-password");
		await dom.waitFor(() => /ready/.test(dom.text()));
	});
});

describe("The onboarding welcome step", () => {
	const flow = {
		title: "Set up Remit",
		steps: [{ title: "Welcome", description: "What Remit does." }],
		activeStep: 0,
		onStepChange: () => undefined,
	};

	it("offers the import beside adding an account, where /onboarding mounts it", () => {
		harness = createDomHarness();
		const imported: string[] = [];
		harness.renderApp(
			createElement(StepWelcome, {
				flow,
				onStart: () => undefined,
				onImportConfig: () => imported.push("import"),
			}),
		);

		assert.match(harness.text(), /Add your first account/);
		harness.click(harness.byText("button", "Import a config file"));
		assert.deepEqual(imported, ["import"]);
	});

	it("offers no import where the wizard is embedded to add an account", () => {
		harness = createDomHarness();
		harness.renderApp(
			createElement(StepWelcome, { flow, onStart: () => undefined }),
		);

		assert.match(harness.text(), /Add your first account/);
		assert.equal(
			harness
				.queryAll("button")
				.some((button) => button.textContent === "Import a config file"),
			false,
		);
	});
});
