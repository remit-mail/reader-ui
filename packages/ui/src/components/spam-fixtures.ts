import type {
	RemitImapSpamChecked,
	RemitImapSpamReason,
	RemitImapSpamReasonName,
	RemitImapSpamThresholdsSet,
} from "@remit/api-http-client/types.gen.ts";
import type { LabelChipData } from "./label-chip.js";

export const spamThresholdsFixture: RemitImapSpamThresholdsSet = {
	state: "Set",
	cleanBelow: 0.4,
	spamAt: 0.85,
};

export const spamLabelFixture: LabelChipData = {
	labelId: "label-spam",
	name: "Spam",
	color: "Orange",
};

const reason = (
	name: RemitImapSpamReasonName,
	score: number,
	options: string[] = [],
): RemitImapSpamReason => ({ name, symbol: name, score, options });

export const warnSpamVerdict: RemitImapSpamChecked = {
	state: "Checked",
	score: 0.72,
	action: "Warn",
	kind: "Spam",
	modelOutcome: "OutOfBand",
	decidedBy: "Rspamd",
	reasons: [
		reason("LinkTextMismatch", 0.3, ["bank.example -> login-check.example"]),
		reason("FirstContactDomain", 0.25, ["sender-domain.example"]),
		reason("ProviderSpam", 0.17),
	],
};
