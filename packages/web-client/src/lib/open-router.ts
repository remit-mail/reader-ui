import { client } from "@remit/api-http-client/client.gen.ts";
import type {
	RemitImapClassificationPresetId,
	RemitImapClassificationSettings,
	RemitImapClassificationTestResponse,
	RemitImapUserSettingsResponse,
} from "@remit/api-http-client/types.gen.ts";
import { ClassificationValueSource } from "@remit/domain-enums";
import type { RouterHistory } from "@tanstack/react-router";
import { codedApiErrorBody } from "./api";

// The next four stand in for the generated client until the pins know OpenRouter
// (remit-mail/reader#2159).
export const OPEN_ROUTER =
	"OpenRouter" as string as RemitImapClassificationPresetId;

export const hasNoCredit = (
	result: RemitImapClassificationTestResponse,
): boolean =>
	result.state === "Failed" && (result.kind as string) === "NoCredit";

export interface ConnectOpenRouterInput {
	code: string;
	codeVerifier: string;
}

export const postOpenRouterCode = async (
	body: ConnectOpenRouterInput,
): Promise<RemitImapUserSettingsResponse> => {
	const { data } = await client.post<
		{ 200: RemitImapUserSettingsResponse },
		unknown,
		true
	>({
		url: "/settings/classification-provider/openrouter",
		body,
		headers: { "Content-Type": "application/json" },
		throwOnError: true,
	});
	return data;
};

export const OPEN_ROUTER_KEYS = "https://openrouter.ai/settings/keys";
export const OPEN_ROUTER_CREDITS = "https://openrouter.ai/settings/credits";

const RETURN_PATH = "/settings/classification";
export const VERIFIER_KEY = "remit.open-router-verifier";

/** OpenRouter sends nobody back to plain http, and no browser makes the hash there. */
export const canSignInAtOpenRouter = (): boolean => window.isSecureContext;

export const isConnectedToOpenRouter = (
	settings: RemitImapClassificationSettings,
): boolean =>
	settings.state === "Configured" &&
	settings.presetId === OPEN_ROUTER &&
	settings.sources.apiKey === ClassificationValueSource.Saved;

const base64url = (bytes: Uint8Array): string =>
	btoa(String.fromCharCode(...bytes))
		.replaceAll("+", "-")
		.replaceAll("/", "_")
		.replaceAll("=", "");

/** Keeps a new verifier in this tab. Only its hash is in the address. */
export const openRouterSignInUrl = async (): Promise<string> => {
	const verifier = base64url(crypto.getRandomValues(new Uint8Array(32)));
	const hash = await crypto.subtle.digest(
		"SHA-256",
		new TextEncoder().encode(verifier),
	);
	sessionStorage.setItem(VERIFIER_KEY, verifier);
	const url = new URL("https://openrouter.ai/auth");
	url.search = new URLSearchParams({
		callback_url: `${window.location.origin}${RETURN_PATH}`,
		code_challenge: base64url(new Uint8Array(hash)),
		code_challenge_method: "S256",
		key_label: "Remit",
	}).toString();
	return url.href;
};

let returnedCode: string | null = null;

/**
 * Takes the code out of the address as the router is made: before the sign-in
 * gate, a request or a page view can see it.
 */
export const takeCodeFromAddress = (history: RouterHistory): void => {
	const { pathname, search } = history.location;
	if (pathname !== RETURN_PATH) return;
	const code = new URLSearchParams(search).get("code");
	if (code === null) return;
	returnedCode = code;
	history.replace(RETURN_PATH);
	history.flush();
};

export interface OpenRouterReturn {
	/** Absent when the person cancelled. */
	code: string | null;
	/** Absent when the sign-in started in another window. */
	verifier: string | null;
}

/** Whether this tab came back from OpenRouter, or was sent a code. */
export const readOpenRouterReturn = (): OpenRouterReturn | null => {
	const verifier = sessionStorage.getItem(VERIFIER_KEY);
	return returnedCode === null && verifier === null
		? null
		: { code: returnedCode, verifier };
};

/** The same, once: nothing is left to send again. */
export const takeOpenRouterReturn = (): OpenRouterReturn | null => {
	const back = readOpenRouterReturn();
	returnedCode = null;
	sessionStorage.removeItem(VERIFIER_KEY);
	return back;
};

export const openRouterRefusal = (
	error: unknown,
): "Refused" | "Unreachable" | undefined => {
	const code: string | undefined = codedApiErrorBody(error)?.code;
	if (code === "open_router_refused") return "Refused";
	if (code === "open_router_unreachable") return "Unreachable";
	return undefined;
};
