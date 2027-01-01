/** The app's own translations, loaded the way a browser loads them. */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { after, before, describe, it } from "node:test";

type Texts = { [key: string]: string | Texts };

const textsOf = (language: string, namespace: string): Map<string, string> => {
	const url = `../../public/locales/${language}/${namespace}.json`;
	const flat = (texts: Texts, prefix = ""): [string, string][] =>
		Object.entries(texts).flatMap(([key, text]) =>
			typeof text === "string"
				? [[prefix + key, text]]
				: flat(text, `${prefix}${key}.`),
		);
	return new Map(
		flat(JSON.parse(readFileSync(new URL(url, import.meta.url), "utf8"))),
	);
};

const originalFetch = globalThis.fetch;
const originalNavigator = Object.getOwnPropertyDescriptor(
	globalThis,
	"navigator",
);
const speak = (...languages: string[]) =>
	Object.defineProperty(globalThis, "navigator", {
		value: { languages },
		configurable: true,
	});

let i18n: typeof import("./i18n").default;
let whileLoading: string[];

before(async () => {
	speak("nl-NL", "nl", "en-US", "en");
	const { promise: filesMayCome, resolve: letFilesCome } =
		Promise.withResolvers<void>();
	globalThis.fetch = (async (input: RequestInfo | URL) => {
		await filesMayCome;
		const file = new URL(`../../public${input}`, import.meta.url);
		return new Response(readFileSync(file, "utf8"));
	}) as typeof fetch;
	({ default: i18n } = await import("./i18n"));
	const loaded = new Promise((resolve) => i18n.on("initialized", resolve));
	whileLoading = [
		i18n.t("install.title", "Install app"),
		i18n.t("mail:sidebar.trash", { defaultValue: "INBOX.Bin" }),
	];
	letFilesCome();
	await loaded;
});

after(() => {
	globalThis.fetch = originalFetch;
	if (originalNavigator)
		Object.defineProperty(globalThis, "navigator", originalNavigator);
});

describe("the translations", () => {
	it("show the text from the code until the files are in", () =>
		assert.deepEqual(whileLoading, ["Install app", "INBOX.Bin"]));

	for (const [languages, expected] of [
		[["nl-NL", "nl", "en-US", "en"], "nl"],
		[["de-CH"], "de"],
		[["fr-CA", "en-CA"], "fr"],
		[["es-ES", "nl"], "nl"],
		[["es-ES"], "en"],
	] as const)
		it(`are in ${expected} for a browser set to ${languages}`, async () => {
			speak(...languages);
			await i18n.changeLanguage();
			assert.equal(i18n.resolvedLanguage, expected);
		});

	for (const language of ["en", "nl", "de", "fr"])
		for (const namespace of ["common", "mail"])
			it(`read as the ${language} ${namespace} file says, or else in English`, async () => {
				await i18n.changeLanguage(language);
				const t = i18n.getFixedT(null, namespace);
				const own = textsOf(language, namespace);
				const value = `<b>1,5 & "2/3"</b> {{usage}} $t(addCalendar.title)`;
				for (const [key, english] of textsOf("en", namespace))
					assert.equal(
						t(key, { usage: value, limit: value }),
						(own.get(key) ?? english).replace(
							/\{\{(usage|limit)\}\}/,
							() => value,
						),
					);
			});

	it("fall back to the text from the code, and to a folder's own name", () => {
		assert.equal(i18n.t("no.such.text", "From the code"), "From the code");
		const name = `<i>A & B / C</i>`;
		assert.equal(i18n.t("mail:sidebar.none", { defaultValue: name }), name);
	});
});
