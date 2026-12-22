import assert from "node:assert/strict";
import { afterEach, describe, it } from "node:test";
import { QueryClient } from "@tanstack/react-query";
import { createElement } from "react";
import "../../lib/client";
import { __resetFatalError } from "../../lib/fatal-error";
import { createDomHarness, type DomHarness } from "../../test-support/dom";
import {
	type HttpCall,
	type HttpMock,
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

const importedAccount = (): Record<string, unknown> => ({
	accountId: ACCOUNT_ID,
	accountConfigId: "cfg-1",
	username: "a@example.test",
	email: "a@example.test",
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
	onImport?: (call: HttpCall) => unknown;
	accounts?: Array<Record<string, unknown>>;
}

/** A promise the test settles, for a server that takes its time. */
const held = (): { promise: Promise<void>; resolve: () => void } => {
	let resolve = () => {};
	const promise = new Promise<void>((settle) => {
		resolve = settle;
	});
	return { promise, resolve };
};

const done: string[] = [];

const start = (backend: Backend = {}): DomHarness => {
	done.length = 0;
	http = mockFetch((call) => {
		if (call.path === "/config/import") {
			return backend.onImport?.(call) ?? report();
		}
		if (call.path === "/config") {
			return { accounts: backend.accounts ?? [], mailboxes: [] };
		}
		if (call.path === "/accounts/test-connection") {
			return { imapSuccess: true, smtpSuccess: true };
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
		assert.match(dom.text(), /Existing accounts keep their server settings/);
		assert.doesNotMatch(dom.text(), /Stop, keep this instance/);
		assert.deepEqual(done, []);
	});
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
		const written = held();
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
		await dom.flush();
		dom.click(dom.byText("button", "Import 1 changes"));
		await dom.flush();

		const open = dom
			.queryAll<HTMLButtonElement>("button")
			.filter((button) => !button.disabled)
			.map((button) => button.textContent ?? "");
		assert.deepEqual(
			open.filter((label) => /Exit|another file|File/.test(label)),
			[],
		);

		written.resolve();
		await dom.wait(20);
		await dom.flush();
		assert.match(dom.text(), /These accounts need credentials/);
	});

	it("marks the account ready once its password is verified and stored", async () => {
		const dom = start({
			onImport: applied(),
			accounts: [importedAccount()],
		});
		await pickFile(dom, "config.json", CONFIG);
		dom.click(checkButton(dom));
		await dom.flush();
		dom.click(dom.byText("button", "Import 1 changes"));
		await dom.flush();
		await dom.wait(20);
		await dom.flush();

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
