/**
 * The editor mounted for real: a document it opens on renders as structure, and
 * the value it reports back is the HTML that would be sent.
 */
import "@remit/test-dom";
import assert from "node:assert/strict";
import { afterEach, beforeEach, describe, it } from "node:test";
import { act, createElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import { RichTextEditor } from "./rich-text-editor.js";
import type { RichTextValue } from "./rich-text-value.js";
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
} from "./ui/select.js";

const DOCUMENT = [
	"<h2>Quarterly numbers</h2>",
	"<ul><li>Revenue up</li></ul>",
	"<table><tbody><tr><td>EMEA</td><td>412</td></tr></tbody></table>",
].join("");

// Lexical scrolls the caret into view, and the test DOM lays nothing out.
Object.defineProperty(Range.prototype, "getBoundingClientRect", {
	configurable: true,
	value: () => ({ top: 0, bottom: 0, left: 0, right: 0, width: 0, height: 0 }),
});

let container: HTMLElement;
let root: Root;

/** The toolbar acts on mousedown, so a click alone never reaches it. */
const press = (scope: HTMLElement, label: string): void => {
	const button = scope.querySelector<HTMLButtonElement>(
		`button[aria-label="${label}"]`,
	);
	if (!button) throw new Error(`no toolbar button labelled ${label}`);
	button.dispatchEvent(
		new MouseEvent("mousedown", { bubbles: true, cancelable: true }),
	);
};

// A container is used once. React refuses to create a second root over one it
// has already owned, and the editor holds a contenteditable that outlives the
// unmount otherwise.
beforeEach(() => {
	container = document.createElement("div");
	document.body.append(container);
});

afterEach(async () => {
	await act(async () => {
		root.unmount();
	});
	container.remove();
});

describe("RichTextEditor", () => {
	it("renders the document it opens on and reports it back", async () => {
		const seen: RichTextValue[] = [];

		await act(async () => {
			root = createRoot(container);
			root.render(
				createElement(RichTextEditor, {
					initialHtml: DOCUMENT,
					onChange: (value: RichTextValue) => {
						seen.push(value);
					},
				}),
			);
		});

		const editable = container.querySelector("[data-testid=compose-body]");
		assert.ok(editable, "the editable surface is mounted");
		assert.ok(editable.querySelector("h2"), "the heading renders as a heading");
		assert.ok(editable.querySelector("ul li"), "the list renders as a list");
		assert.ok(
			editable.querySelector("table td"),
			"the table renders as a table",
		);

		const latest = seen.at(-1);
		assert.ok(latest, "the editor reported its value");
		assert.match(latest.html, /<table/);
		assert.match(latest.text, /## Quarterly numbers/);
	});

	it("opens a document with the caret in a link at its end", async () => {
		await act(async () => {
			root = createRoot(container);
			root.render(
				createElement(RichTextEditor, {
					initialHtml:
						'<p>The agenda is at <a href="https://example.com">example.com</a></p>',
					initialCaret: "end",
				}),
			);
		});
		await act(async () => {
			await new Promise((resolve) => setTimeout(resolve, 0));
		});

		assert.equal(
			container.querySelector("[data-testid=compose-body] a")?.textContent,
			"example.com",
		);
		assert.equal(
			container
				.querySelector('button[aria-label="Link (Ctrl+K)"]')
				?.getAttribute("aria-pressed"),
			"true",
		);
	});

	it("asks for an address rather than inserting an empty link", async () => {
		await act(async () => {
			root = createRoot(container);
			root.render(createElement(RichTextEditor, {}));
		});

		assert.equal(
			container.querySelector("[aria-label='Link address']"),
			null,
			"the address field stays out of the way until it is asked for",
		);

		await act(async () => {
			press(container, "Link (Ctrl+K)");
		});

		const field = container.querySelector<HTMLInputElement>(
			"[aria-label='Link address']",
		);
		assert.ok(field, "clicking Link opens the address field");
		assert.equal(field.value, "https://");
	});
});

/**
 * The writing surface is loaded on its own chunk, so it mounts whenever that
 * chunk arrives rather than when the composer opened. A reader who pressed
 * Compose and started typing in the search field, the recipients or the subject
 * is mid-sentence by then, and the caret is theirs.
 */
describe("RichTextEditor opening on a caret", () => {
	const mount = async (): Promise<void> => {
		await act(async () => {
			root = createRoot(container);
			root.render(createElement(RichTextEditor, { initialCaret: "start" }));
		});
		// The caret is claimed off a timer, so let it run.
		await act(async () => {
			await new Promise((resolve) => setTimeout(resolve, 0));
		});
	};

	it("takes the caret when nothing else holds it", async () => {
		await mount();

		const editable = container.querySelector<HTMLElement>(
			"[data-testid=compose-body]",
		);
		assert.ok(editable, "the editable surface is mounted");
		assert.equal(document.activeElement === editable, true);
	});

	/**
	 * One case per kind of thing that can hold focus when the chunk lands. The
	 * open is only allowed to lose to something the reader is typing in.
	 */
	const holders: readonly [string, () => HTMLElement, boolean][] = [
		[
			"a search field",
			() => {
				const field = document.createElement("input");
				field.setAttribute("aria-label", "Search mail");
				return field;
			},
			true,
		],
		[
			"a subject field with no type attribute",
			() => document.createElement("input"),
			true,
		],
		["a plain textarea", () => document.createElement("textarea"), true],
		[
			"a select being typed through",
			() => document.createElement("select"),
			true,
		],
		[
			"another contenteditable",
			() => {
				const surface = document.createElement("div");
				surface.setAttribute("contenteditable", "true");
				return surface;
			},
			true,
		],
		[
			"the button that opened the composer",
			() => document.createElement("button"),
			false,
		],
		[
			"a checkbox",
			() => {
				const box = document.createElement("input");
				box.setAttribute("type", "checkbox");
				return box;
			},
			false,
		],
	];

	for (const [what, build, keepsIt] of holders) {
		it(`${keepsIt ? "leaves the caret on" : "takes the caret from"} ${what}`, async () => {
			const elsewhere = build();
			elsewhere.setAttribute("data-holder", "");
			document.body.append(elsewhere);
			elsewhere.focus();

			await mount();

			const held = document.activeElement?.hasAttribute("data-holder") === true;
			elsewhere.remove();
			assert.equal(held, keepsIt);
		});
	}

	for (const state of ["closed", "open"]) {
		it(`leaves the focus in a Fabric select that is ${state}`, async () => {
			const host = document.createElement("div");
			document.body.append(host);
			const picker = createRoot(host);
			await act(async () =>
				picker.render(
					createElement(
						Select,
						null,
						createElement(SelectTrigger),
						createElement(
							SelectContent,
							null,
							createElement(SelectItem, { value: "work" }, "Work"),
						),
					),
				),
			);
			const trigger = host.querySelector("button");
			assert.ok(trigger, "the select is mounted");
			trigger.focus();
			if (state === "open") await act(async () => trigger.click());
			const held = document.activeElement;
			const onTrigger = held === trigger;

			await mount();

			const kept = document.activeElement === held;
			await act(async () => picker.unmount());
			host.remove();
			assert.equal(onTrigger, state === "closed");
			assert.equal(kept, true);
		});
	}
});
