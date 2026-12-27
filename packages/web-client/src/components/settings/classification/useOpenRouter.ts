import type { RemitImapClassificationTestResponse } from "@remit/api-http-client/types.gen.ts";
import {
	ClassificationFailureKind,
	ClassificationPresetId,
} from "@remit/domain-enums";
import { useEffect, useEffectEvent, useRef, useState } from "react";
import {
	useConnectOpenRouter,
	useTestClassification,
} from "../../../hooks/useClassificationSettings";
import { useRedirectEnded } from "../../../hooks/useRedirectEnded";
import {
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
	/** Where the focus goes. "FirstConnect" is the button once no provider is set. */
	focus: "Connect" | "FirstConnect" | "Account" | null;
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
	if (
		result.state === "Failed" &&
		result.kind === ClassificationFailureKind.NoCredit
	)
		return { kind: "NoCredit" };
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
		return (show: () => void) => {
			if (turn.current === mine) show();
		};
	};

	const runTest = (model: string): Promise<OpenRouterNotice> =>
		tryKey
			.mutateAsync({
				body: {
					presetId: ClassificationPresetId.OpenRouter,
					model,
					baseUrl: "",
					apiKey: "",
				},
			})
			.then(noticeOf, (error) => ({
				kind: "Failure",
				failure: { title: "The test of OpenRouter did not run", error },
			}));

	const finish = useEffectEvent(({ code, verifier }: OpenRouterReturn) => {
		if (code === null || verifier === null) return;
		const ifCurrent = next();
		// The answer is awaited here, because StrictMode takes a mutation started in
		// an effect away from its hook.
		void connect.mutateAsync({ body: { code, codeVerifier: verifier } }).then(
			({ classification }) => {
				setStep("Idle");
				ifCurrent(() => setFocus("Account"));
				const model =
					classification.state === "Configured" ? classification.model : "";
				void runTest(model).then((tested) => {
					if (tested.kind === "Test" && tested.result.state === "Passed")
						return;
					ifCurrent(() => setNotice(tested));
				});
			},
			(error) => {
				setStep("Idle");
				const kind = openRouterRefusal(error);
				const title = "Connecting OpenRouter didn't finish";
				ifCurrent(() =>
					setNotice(
						kind ? { kind } : { kind: "Failure", failure: { title, error } },
					),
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
		if (end === "stalled") setNotice({ kind: "NotOpened" });
	});

	return {
		step,
		notice,
		returned,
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
			const ifCurrent = next();
			setStep("Testing");
			void runTest(model).then((tested) => {
				setStep((current) => (current === "Testing" ? "Idle" : current));
				ifCurrent(() => setNotice(tested));
			});
		},
		pickedOther: () => {
			next();
			setReturned(false);
		},
		disconnecting: next,
		disconnected: () => setFocus("FirstConnect"),
	};
};
