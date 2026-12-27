import assert from "node:assert";
import { describe, test } from "node:test";
import type {
	RemitImapClassificationConfigured,
	RemitImapClassificationPreset,
} from "@remit/api-http-client/types.gen.ts";
import {
	BAD_URL,
	draftForPreset,
	groupPresets,
	LIMIT_INVALID,
	PASTE_KEY,
	parseDailyLimit,
	providerSave,
} from "./classification.js";

const mistral: RemitImapClassificationPreset = {
	presetId: "Mistral",
	label: "Mistral",
	group: "Hosted",
	adapterShape: "ChatJsonSchema",
	defaultBaseUrl: "https://api.mistral.ai/v1",
	defaultModel: "mistral-small-latest",
	needsKey: true,
	price: { state: "NoPrice" },
};

const local: RemitImapClassificationPreset = {
	presetId: "Local",
	label: "Local",
	group: "Local",
	adapterShape: "ChatJsonSchema",
	defaultModel: "llama3.1:8b",
	needsKey: false,
	price: { state: "NoPrice" },
};

const jina: RemitImapClassificationPreset = {
	...mistral,
	presetId: "Jina",
	label: "Jina",
};

// An answer without `sources`.
const savedMistral = {
	state: "Configured",
	presetId: "Mistral",
	model: "mistral-small-latest",
	baseUrl: "https://api.mistral.ai/v1",
	enabled: false,
	dailyLimit: 500,
	usage: [],
} as unknown as RemitImapClassificationConfigured;

const draft = (
	overrides: Partial<Parameters<typeof providerSave>[0]> = {},
) => ({
	model: "",
	baseUrl: "",
	apiKey: "",
	...overrides,
});

describe("providerSave", () => {
	test("asks for a key when the preset needs one and none is saved", () => {
		const result = providerSave(draft(), mistral, {
			state: "NotConfigured",
		});
		assert.deepStrictEqual(result, {
			ok: false,
			field: "ApiKey",
			message: PASTE_KEY,
		});
	});

	test("keeps the saved key of the same preset without naming the preset", () => {
		const result = providerSave(
			draft({ model: " mistral-large " }),
			mistral,
			savedMistral,
		);
		assert.deepStrictEqual(result, {
			ok: true,
			body: { classificationModel: "mistral-large", classificationBaseUrl: "" },
		});
	});

	test("names the preset and its key when switching", () => {
		const result = providerSave(
			draft({ apiKey: "jina-key" }),
			jina,
			savedMistral,
		);
		assert.deepStrictEqual(result, {
			ok: true,
			body: {
				classificationPresetId: "Jina",
				classificationModel: "",
				classificationBaseUrl: "",
				classificationApiKey: "jina-key",
			},
		});
	});

	test("refuses a base URL that is not http or https", () => {
		const result = providerSave(
			draft({ baseUrl: "ftp://gpu-box.lan" }),
			local,
			{ state: "NotConfigured" },
		);
		assert.deepStrictEqual(result, {
			ok: false,
			field: "BaseUrl",
			message: BAD_URL,
		});
	});

	test("requires a base URL when the preset has no default", () => {
		const result = providerSave(draft(), local, {
			state: "NotConfigured",
		});
		assert.deepStrictEqual(result, {
			ok: false,
			field: "BaseUrl",
			message: BAD_URL,
		});
	});

	test("sends no key for a preset that needs none", () => {
		const result = providerSave(
			draft({
				baseUrl: "http://gpu-box.lan:11434/v1",
				apiKey: "stray",
			}),
			local,
			{ state: "NotConfigured" },
		);
		assert.deepStrictEqual(result, {
			ok: true,
			body: {
				classificationPresetId: "Local",
				classificationModel: "",
				classificationBaseUrl: "http://gpu-box.lan:11434/v1",
			},
		});
	});
});

describe("draftForPreset", () => {
	test("leaves the provider's defaults out of the fields", () => {
		assert.deepStrictEqual(draftForPreset(mistral, savedMistral), draft());
	});

	test("fills in a model and an address of the person's own", () => {
		assert.deepStrictEqual(
			draftForPreset(mistral, {
				...savedMistral,
				model: "mistral-large",
				baseUrl: "https://proxy.example/v1",
			}),
			draft({ model: "mistral-large", baseUrl: "https://proxy.example/v1" }),
		);
	});

	test("starts empty for another provider", () => {
		assert.deepStrictEqual(
			draftForPreset(jina, { ...savedMistral, model: "mistral-large" }),
			draft(),
		);
	});
});

describe("groupPresets", () => {
	test("keeps one group per preset group in first-seen order", () => {
		const groups = groupPresets([mistral, local, jina]);
		assert.deepStrictEqual(
			groups.map((group) => [
				group.group,
				group.presets.map((preset) => preset.presetId),
			]),
			[
				["Hosted", ["Mistral", "Jina"]],
				["Local", ["Local"]],
			],
		);
	});
});

describe("parseDailyLimit", () => {
	test("accepts a whole number of 1 or more", () => {
		assert.deepStrictEqual(parseDailyLimit(" 750 "), { ok: true, limit: 750 });
		assert.deepStrictEqual(parseDailyLimit("1"), { ok: true, limit: 1 });
	});

	test("refuses zero, fractions, signs, empty and past int32", () => {
		for (const value of ["0", "1.5", "-3", "+3", "", "1e3", "2147483648"]) {
			assert.deepStrictEqual(parseDailyLimit(value), {
				ok: false,
				message: LIMIT_INVALID,
			});
		}
	});
});
