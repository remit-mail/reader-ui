import type { RemitImapClassificationTestResponse } from "@remit/api-http-client/types.gen.ts";
import { useEffect, useEffectEvent, useRef, useState } from "react";
import {
	useConnectOpenRouter,
	useTestClassification,
} from "../../../hooks/useClassificationSettings";
import { useRedirectEnded } from "../../../hooks/useRedirectEnded";
import { draftFromSettings } from "../../../lib/classification";
import {
	hasNoCredit,
	OPEN_ROUTER,
	type OpenRouterReturn,
	openRouterRefusal,
	openRouterSignInUrl,
	readOpenRouterReturn,
	takeOpenRouterReturn,
} from "../../../lib/open-router";
import type { ClassificationFailure } from "./ClassificationFailureAlert";

export type OpenRouterNotice =
	| {
			kind:
				| "Refused"
				| "Unreachable"
				| "OtherWindow"
				| "NotOpened"
				| "NoCredit"
				| "KeyRejected";
	  }
	| { kind: "Test"; result: RemitImapClassificationTestResponse }
	| { kind: "Failure"; failure: ClassificationFailure };

export interface OpenRouter {
	step: "Idle" | "Opening" | "Connecting" | "Testing";
	/** The one notice about OpenRouter. Its form is on screen while there is one. */
	notice: OpenRouterNotice | null;
	/** This page opened on a return from OpenRouter, and no other provider was picked since. */
	returned: boolean;
	/** Goes up when a sign-in stored a key. */
	connects: number;
	focus: "Connect" | "Account" | null;
	focused: () => void;
	signIn: () => void;
	test: (model: string) => void;
	pickedOther: () => void;
	disconnecting: () => void;
	disconnected: () => void;
}

const startOf = (
	back: OpenRouterReturn | null,
): Pick<OpenRouter, "step" | "notice"> => {
	if (!back?.code) return { step: "Idle", notice: null };
	return back.verifier
		? { step: "Connecting", notice: null }
		: { step: "Idle", notice: { kind: "OtherWindow" } };
};

const noticeOf = (
	result: RemitImapClassificationTestResponse,
): OpenRouterNotice => {
	if (hasNoCredit(result)) return { kind: "NoCredit" };
	if (result.state === "Failed" && result.field === "ApiKey")
		return { kind: "KeyRejected" };
	return { kind: "Test", result };
};

/**
 * The trip to OpenRouter and back. It lives above the provider card, which
 * starts over when the first provider is saved.
 */
export const useOpenRouter = (): OpenRouter => {
	const [back] = useState(readOpenRouterReturn);
	const [step, setStep] = useState(startOf(back).step);
	const [notice, setNotice] = useState(startOf(back).notice);
	const [returned, setReturned] = useState(back !== null);
	const [connects, setConnects] = useState(0);
	const [focus, setFocus] = useState<OpenRouter["focus"]>(
		back === null ? null : "Connect",
	);
	const connect = useConnectOpenRouter();
	const tryKey = useTestClassification();

	// An answer that comes after the person went on to something else shows nothing.
	const turn = useRef(0);
	const next = () => {
		setNotice(null);
		turn.current += 1;
		const mine = turn.current;
		return (shown: OpenRouterNotice) => {
			if (turn.current === mine) setNotice(shown);
		};
	};

	const runTest = (model: string, shows: (result: OpenRouterNotice) => void) =>
		tryKey
			.mutateAsync({
				body: { presetId: OPEN_ROUTER, model, baseUrl: "", apiKey: "" },
			})
			.then(
				(result) => shows(noticeOf(result)),
				(error) =>
					shows({
						kind: "Failure",
						failure: { title: "The test of OpenRouter did not run", error },
					}),
			);

	const finish = useEffectEvent(({ code, verifier }: OpenRouterReturn) => {
		if (code === null || verifier === null) return;
		const show = next();
		// The answer is awaited here, because StrictMode takes a mutation started in
		// an effect away from its hook.
		void connect.mutateAsync({ code, codeVerifier: verifier }).then(
			({ classification }) => {
				setStep("Idle");
				setConnects((count) => count + 1);
				setFocus("Account");
				void runTest(draftFromSettings(classification).model, (result) => {
					if (result.kind === "Test" && result.result.state === "Passed")
						return;
					show(result);
				});
			},
			(error) => {
				setStep("Idle");
				const kind = openRouterRefusal(error);
				show(
					kind
						? { kind }
						: {
								kind: "Failure",
								failure: {
									title: "Connecting OpenRouter didn't finish",
									error,
								},
							},
				);
			},
		);
	});

	useEffect(() => {
		const taken = takeOpenRouterReturn();
		if (taken) finish(taken);
	}, []);

	const markRedirectStarted = useRedirectEnded((end) => {
		setStep("Idle");
		if (end === "stalled") next()({ kind: "NotOpened" });
	});

	return {
		step,
		notice,
		returned,
		connects,
		focus,
		focused: () => setFocus(null),
		signIn: () => {
			if (step === "Opening" || step === "Connecting") return;
			next();
			setStep("Opening");
			void openRouterSignInUrl().then((url) => {
				markRedirectStarted();
				window.location.assign(url);
			});
		},
		test: (model) => {
			if (step !== "Idle") return;
			const show = next();
			setStep("Testing");
			void runTest(model, show).then(() =>
				setStep((current) => (current === "Testing" ? "Idle" : current)),
			);
		},
		pickedOther: () => {
			next();
			setReturned(false);
		},
		disconnecting: next,
		disconnected: () => setFocus("Connect"),
	};
};
