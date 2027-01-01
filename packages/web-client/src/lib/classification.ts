import type {
	RemitImapClassificationConfigured,
	RemitImapClassificationField,
	RemitImapClassificationPreset,
	RemitImapClassificationPresetGroup,
	RemitImapClassificationPresetId,
	RemitImapClassificationSettings,
	RemitImapClassificationTestFailed,
	RemitImapClassificationUsage,
	RemitImapUpdateUserSettingsInput,
} from "@remit/api-http-client/types.gen.ts";
import { ClassificationPresetId } from "@remit/domain-enums";
import { codedApiErrorBody } from "./api";
import { buildBugReportContext, buildGitHubIssueUrl } from "./bug-report";
import { formatDate } from "./format";

export interface ProviderDraft {
	model: string;
	baseUrl: string;
	apiKey: string;
}

export const savedPresetId = (
	settings: RemitImapClassificationSettings,
): RemitImapClassificationPresetId | undefined =>
	settings.state === "NotConfigured" ? undefined : settings.presetId;

/** The provider that runs now. When it needs a key, it has one. */
const runsNow = (
	settings: RemitImapClassificationSettings,
	preset: RemitImapClassificationPreset,
): settings is RemitImapClassificationConfigured =>
	settings.state === "Configured" && settings.presetId === preset.presetId;

export const hasKey = (
	settings: RemitImapClassificationSettings,
	preset: RemitImapClassificationPreset,
): boolean => preset.needsKey && runsNow(settings, preset);

/** Fills only what differs from the provider's defaults: an empty field uses those. */
export const draftForPreset = (
	preset: RemitImapClassificationPreset,
	settings: RemitImapClassificationSettings,
): ProviderDraft => {
	if (!runsNow(settings, preset)) return { model: "", baseUrl: "", apiKey: "" };
	const { model, baseUrl } = settings;
	return {
		model: model === preset.defaultModel ? "" : model,
		baseUrl: baseUrl === preset.defaultBaseUrl ? "" : baseUrl,
		apiKey: "",
	};
};

/** What people call the service. An address of their own is no company. */
export const serviceOf = (
	{ baseUrl }: RemitImapClassificationConfigured,
	preset: RemitImapClassificationPreset | undefined,
): { service: string; isCompany: boolean } =>
	preset?.group === "Hosted" && preset.defaultBaseUrl === baseUrl
		? { service: preset.label, isCompany: true }
		: { service: new URL(baseUrl).host, isCompany: false };

export interface PresetGroup {
	group: RemitImapClassificationPresetGroup;
	label: string;
	presets: RemitImapClassificationPreset[];
}

const GROUP_LABELS: Record<RemitImapClassificationPresetGroup, string> = {
	Hosted: "Hosted",
	Custom: "Your own endpoint",
	Local: "Self-hosted",
};

export const groupPresets = (
	presets: readonly RemitImapClassificationPreset[],
): PresetGroup[] => {
	const groups: PresetGroup[] = [];
	for (const preset of presets) {
		const existing = groups.find((entry) => entry.group === preset.group);
		if (existing) {
			existing.presets.push(preset);
			continue;
		}
		groups.push({
			group: preset.group,
			label: GROUP_LABELS[preset.group],
			presets: [preset],
		});
	}
	return groups;
};

export const needsBaseUrl = (preset: RemitImapClassificationPreset): boolean =>
	preset.defaultBaseUrl === undefined;

export type ProviderSave =
	| { ok: true; body: RemitImapUpdateUserSettingsInput }
	| { ok: false; field: RemitImapClassificationField; message: string };

export const PASTE_KEY = "Paste an API key";

export const isKeyRequiredRefusal = (error: unknown): boolean =>
	codedApiErrorBody(error)?.code === "classification_api_key_required";

export const BAD_URL = "Enter a URL that starts with http:// or https://";

const isHttpUrl = (value: string): boolean => {
	if (!URL.canParse(value)) return false;
	const { protocol } = new URL(value);
	return protocol === "http:" || protocol === "https:";
};

export const providerSave = (
	draft: ProviderDraft,
	preset: RemitImapClassificationPreset,
	settings: RemitImapClassificationSettings,
): ProviderSave => {
	const baseUrl = draft.baseUrl.trim();
	const apiKey = draft.apiKey.trim();
	if (baseUrl === "" ? needsBaseUrl(preset) : !isHttpUrl(baseUrl)) {
		return { ok: false, field: "BaseUrl", message: BAD_URL };
	}
	if (preset.needsKey && apiKey === "" && !hasKey(settings, preset)) {
		return { ok: false, field: "ApiKey", message: PASTE_KEY };
	}
	const switching = savedPresetId(settings) !== preset.presetId;
	return {
		ok: true,
		body: {
			...(switching ? { classificationPresetId: preset.presetId } : {}),
			classificationModel: draft.model.trim(),
			classificationBaseUrl: baseUrl,
			...(preset.needsKey && apiKey !== ""
				? { classificationApiKey: apiKey }
				: {}),
		},
	};
};

export const switchingFrom = (
	settings: RemitImapClassificationSettings,
	presetId: RemitImapClassificationPresetId | undefined,
	presets: readonly RemitImapClassificationPreset[],
): RemitImapClassificationPreset | undefined => {
	const current = savedPresetId(settings);
	if (current === undefined || presetId === undefined) return undefined;
	if (current === presetId) return undefined;
	return presets.find((preset) => preset.presetId === current);
};

export const testFailureHeadline = (
	failure: RemitImapClassificationTestFailed,
): string => {
	const answer =
		failure.status === undefined ? failure.kind : `${failure.status}`;
	return `Test failed after ${failure.latencyMs} ms: ${answer}`;
};

export const classificationReportHref = (
	title: string,
	detail: string,
): string =>
	buildGitHubIssueUrl(
		buildBugReportContext({
			title: `Mail classification: ${title}`,
			errorMessage: `${title}. ${detail}`,
		}),
	);

export const presetNote = (preset: RemitImapClassificationPreset): string => {
	const key =
		preset.presetId === ClassificationPresetId.OpenRouter
			? "New mail goes to OpenRouter, and you pay OpenRouter."
			: preset.needsKey
				? "Needs an API key."
				: "No key needed.";
	if (preset.price.state !== "Priced") return key;
	const price = new Intl.NumberFormat("en", {
		style: "currency",
		currency: preset.price.currency,
		maximumFractionDigits: 4,
	}).format(preset.price.perMillionInputTokens);
	return `${key} ${price} per million input tokens.`;
};

export const LIMIT_INVALID = "Enter a whole number of 1 or more.";

const INT32_MAX = 2_147_483_647;

export type DailyLimitInput =
	| { ok: true; limit: number }
	| { ok: false; message: string };

export const parseDailyLimit = (value: string): DailyLimitInput => {
	const trimmed = value.trim();
	if (!/^\d+$/.test(trimmed)) return { ok: false, message: LIMIT_INVALID };
	const limit = Number(trimmed);
	if (limit < 1 || limit > INT32_MAX) {
		return { ok: false, message: LIMIT_INVALID };
	}
	return { ok: true, limit };
};

export const isCapped = (usage: RemitImapClassificationUsage): boolean =>
	usage.calls >= usage.dailyLimit;

export const usageCost = (
	usage: RemitImapClassificationUsage,
	preset: RemitImapClassificationPreset | undefined,
): string => {
	const { cost } = usage;
	if (cost.state === "Priced") {
		const format = new Intl.NumberFormat("en", {
			style: "currency",
			currency: cost.currency,
			maximumFractionDigits: 2,
		});
		if (cost.amount > 0 && cost.amount < 0.01) {
			return `under ${format.format(0.01)}`;
		}
		if (cost.amount === 0) return format.format(0);
		return `about ${format.format(cost.amount)}`;
	}
	return preset?.group === "Local" ? "no price, self-hosted" : "no price";
};

export const resetTime = (resetsAt: string): string =>
	formatDate(resetsAt, {
		hour: "2-digit",
		minute: "2-digit",
		timeZoneName: "shortOffset",
	});
