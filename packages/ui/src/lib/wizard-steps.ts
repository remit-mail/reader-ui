/**
 * The selection wizard's vocabulary and derivation (#477).
 *
 * The step list is a function of the verb and the answers so far, and the step
 * is held by id rather than by number: an answer that shortens the list can then
 * never leave a number pointing past its end. Both branching answers — the match
 * door and the scope — are given on a step every variant of the list holds in the
 * same position, and each can only add or drop a step after it.
 */

import {
	clauseFieldLabel,
	type FilterRule,
	hasMatcher,
	type MatchOperator,
	matchJoinWord,
	PROPERTIES_MATCH_HINT,
	type PreviewCount,
	previewSettledReason,
	type RuleClause,
	type RuleScope,
	ruleBlockedCopy,
	unreadableBodyClauses,
} from "../components/filter-rule.js";

/** What the action does. Delete, Move and Organize carry a glyph on the bar; Junk and Mark read live in the overflow menu. */
export type Verb = "delete" | "move" | "junk" | "markRead" | "organize";

export interface VerbCopy {
	label: string;
	/** While it runs — "Moving". */
	present: string;
	/** Once it has — "Moved". */
	past: string;
	/** Warrants the danger variant on the commit control. */
	destructive: boolean;
}

const VERB_COPY: Record<Verb, VerbCopy> = {
	delete: {
		label: "Delete",
		present: "Deleting",
		past: "Deleted",
		destructive: true,
	},
	move: { label: "Move", present: "Moving", past: "Moved", destructive: false },
	junk: {
		label: "Junk",
		present: "Marking as junk",
		past: "Marked as junk",
		destructive: true,
	},
	markRead: {
		label: "Mark read",
		present: "Marking read",
		past: "Marked read",
		destructive: false,
	},
	organize: {
		label: "Organize",
		present: "Organizing",
		past: "Organized",
		destructive: false,
	},
};

export const verbCopy = (verb: Verb): VerbCopy => VERB_COPY[verb];

/**
 * The two choices the match step offers a ticked selection. `selected` is the
 * bounded list of ticked message ids, which no predicate stands in for;
 * `properties` widens to every message matching literal clauses.
 */
export type MatchDoor = "selected" | "properties";

/**
 * What the action is applied to. Beside the two doors sits `escalated`: the
 * selection the list escalated to a predicate, every message matching the query
 * it is showing rather than the rows on screen. It is offered no doors, because
 * the predicate is already the match and there is nothing left to widen; the
 * step names what it covers instead.
 */
export type MatchMode = MatchDoor | "escalated";

export type StepId =
	| "match"
	| "properties"
	| "folder"
	| "rule"
	| "name"
	| "review"
	| "run";

const STEP_LABEL: Record<StepId, string> = {
	match: "Apply to",
	properties: "Properties",
	folder: "Folder",
	rule: "Rule",
	name: "Name",
	review: "Review",
	run: "Run",
};

export const stepLabel = (step: StepId): string => STEP_LABEL[step];

export interface WizardAnswers {
	verb: Verb;
	mode: MatchMode;
	scope?: RuleScope;
	/**
	 * Entered by converting a search rather than by ticking rows. There is
	 * nothing ticked and the query has already answered what this applies to, so the match step is dropped rather than opened past.
	 */
	fromSearch?: boolean;
	/** Irreversible deletes keep their review even over a bounded selection. */
	requiresReview?: boolean;
}

/**
 * The steps this flow walks, in order. The property door earns an editor step,
 * Move and Organize both earn a destination step — a rule that moves nothing is
 * a rule with nothing to commit — Organize earns a scope step after it, and a
 * scope that persists earns a naming step.
 */
export const stepsFor = ({
	verb,
	mode,
	scope,
	fromSearch,
	requiresReview = false,
}: WizardAnswers): StepId[] => {
	const opening: StepId[] = fromSearch
		? ["properties"]
		: mode === "properties"
			? ["match", "properties"]
			: ["match"];
	const review: StepId[] =
		mode === "selected" && !requiresReview ? [] : ["review"];
	if (verb === "move") return [...opening, "folder", ...review, "run"];
	if (verb === "organize") {
		if (scope === "standing" || scope === "until") {
			return [...opening, "folder", "rule", "name", "review", "run"];
		}
		return [...opening, "folder", "rule", "review", "run"];
	}
	return [...opening, ...review, "run"];
};

/**
 * Where a held step id sits in the list on screen. A step the current answers
 * dropped resolves to the opening step rather than to a number past the end.
 */
export const stepIndex = (steps: readonly StepId[], step: StepId): number =>
	Math.max(0, steps.indexOf(step));

/**
 * Whether Back leaves the wizard rather than moving a step. The opening step has
 * nothing behind it, and the Run step's action has already happened — walking
 * back to Review from there would offer to commit it a second time.
 */
export const backExits = (steps: readonly StepId[], step: StepId): boolean =>
	stepIndex(steps, step) === 0 || step === "run";

/**
 * The rule as the wizard has it so far. The same fields `FilterRule` carries,
 * with the two the wizard has not asked for yet left absent — a rule is only a
 * whole rule from the review step on.
 */
export interface WizardDraft {
	clauses: readonly RuleClause[];
	matchOperator: MatchOperator;
	/** The Move destination. Absent until the folder step is answered. */
	moveMailboxId?: string;
	/** Absent until the scope step is answered. */
	scope?: RuleScope;
	/** ISO 8601 civil date (`YYYY-MM-DD`) the `until` scope stops on. */
	until?: string;
	name?: string;
}

const asRule = (draft: WizardDraft, scope: RuleScope): FilterRule => ({
	clauses: [...draft.clauses],
	matchOperator: draft.matchOperator,
	moveMailboxId: draft.moveMailboxId,
	scope,
	until: draft.until,
	name: draft.name,
});

/** The draft's body-text clauses the organize matcher cannot read. */
export const unreadableDraftClauses = (draft: WizardDraft): RuleClause[] =>
	unreadableBodyClauses(asRule(draft, draft.scope ?? "once"));

/**
 * Why a scope that persists cannot be saved from the door the wizard is on, or
 * `undefined` when it can. The ticked-rows door is a bounded list of ids and no
 * predicate at all: a rule saved through it carries no clause, so it would
 * match nothing, now and for future mail. The rule editor
 * refuses that shape through `hasMatcher`, and so does this — one question, one
 * answer, in the editor's words (#1193).
 *
 * The one-off scopes are unaffected: they act on the messages the door already
 * resolved rather than on a predicate that has to outlive them.
 */
const missingPredicateReason = (draft: WizardDraft): string | undefined => {
	if (draft.scope !== "standing" && draft.scope !== "until") return undefined;
	if (hasMatcher(asRule(draft, draft.scope))) return undefined;
	return ruleBlockedCopy.noMatch;
};

/**
 * The count the wizard is committing against. `uncounted` is a stated answer,
 * not a missing one: the properties door carries no count until it has run
 * (#477 3.3), so there is nothing to wait for and nothing to display.
 */
export type MatchCount = PreviewCount | { status: "uncounted" };

/**
 * Why a selection spanning accounts cannot become a rule (#477 5.5). A filter
 * belongs to the account it was created for, so the two persisting scopes have
 * nothing to attach to; the one-off scope acts on the messages themselves and is
 * unaffected.
 */
export const crossAccountRuleReason =
	"A rule only works within one account — clear the selection, or pick messages from a single account.";

/** The same restriction on the step that asks for a folder. */
export const crossAccountDestinationReason =
	"A destination only works within one account — clear the selection, or pick messages from a single account.";

/**
 * The same restriction on the step that asks what the action applies to (#523).
 * The properties door is resolved by a preview one account answers, so a
 * selection with no single account has nothing to count it against. The ticked
 * rows are their own match and are unaffected.
 */
export const crossAccountMatchReason =
	"Matching beyond the messages you picked only works within one account — clear the selection, or pick messages from a single account.";

/**
 * Why a selection spanning folders of one account cannot become a rule (#525).
 * The account is settled and the source folder is not, so the restriction the
 * wizard states is the folder one — telling a single-account selection to pick
 * one account is an instruction it cannot follow.
 */
export const crossFolderRuleReason =
	"A rule only works within one folder — clear the selection, or pick messages from a single folder.";

/** The same restriction on the step that asks for a folder. */
export const crossFolderDestinationReason =
	"A destination only works within one folder — clear the selection, or pick messages from a single folder.";

/**
 * Which scope a selection spans more of than the wizard's folder-scoped steps
 * can take. The surface that resolved the selection knows which one it is, so it
 * hands the case over rather than a flag both cases collapse into.
 */
export type SelectionRestriction = "spansAccounts" | "spansFolders";

const RESTRICTION_COPY: Record<
	SelectionRestriction,
	{ rule: string; destination: string }
> = {
	spansAccounts: {
		rule: crossAccountRuleReason,
		destination: crossAccountDestinationReason,
	},
	spansFolders: {
		rule: crossFolderRuleReason,
		destination: crossFolderDestinationReason,
	},
};

/** What a restricted selection leaves the wizard's account-scoped steps to work with. */
export interface WizardScope {
	/**
	 * The account a filter, a folder create and the properties door's preview
	 * all belong to. Absent only when the selection has no single account — a
	 * selection spanning folders of one account keeps it, so its properties door
	 * has something to count against.
	 */
	accountId?: string;
	/** What the rule step states, when the selection cannot reach a saved scope. */
	rule?: string;
	/** What the folder step states, when the selection cannot reach a destination. */
	destination?: string;
}

/**
 * Why an escalated predicate cannot become a rule (#1193). The list resolved it
 * to the query on screen before the wizard opened, so there is no clause to
 * build a rule from — and no door on the match step to get one from. It applies once; the query itself is what makes a filter, from
 * the affordance above the results.
 */
export const escalatedRuleReason =
	"A match this wide applies once — use “Make this a filter” above the results to keep doing it.";

/**
 * Why the two persisting scopes cannot be reached, or `undefined` when they can.
 * Two restrictions land on the same step — a selection spanning more accounts or
 * folders than a rule can take, and a match the wizard was handed already
 * resolved — and both dim the saving scopes and state themselves there. Every
 * surface asks here, so none of them can dim a scope without a reason or state a
 * reason it cannot act on.
 */
export const ruleRestrictionFor = (
	mode: MatchMode,
	scope: WizardScope,
): string | undefined =>
	mode === "escalated" ? escalatedRuleReason : scope.rule;

/**
 * The scope a selection walks the wizard with. A selection with no single
 * account is account-restricted whatever it was handed, since the account is
 * what the filter, the folder create and the preview all hang off.
 */
export const wizardScopeFor = (
	accountId: string | undefined,
	restriction: SelectionRestriction | undefined,
): WizardScope => {
	const applied = accountId === undefined ? "spansAccounts" : restriction;
	if (!applied) return { accountId };
	const copy = RESTRICTION_COPY[applied];
	return {
		accountId: applied === "spansAccounts" ? undefined : accountId,
		rule: copy.rule,
		destination: copy.destination,
	};
};

/**
 * The doors the match step offers. Withholding the properties door is what
 * keeps a selection spanning accounts off a review that waits on a count nobody
 * can take; the step says why in `crossAccountMatchReason`.
 */
export const matchDoorsFor = (
	accountId: string | undefined,
): readonly MatchDoor[] =>
	accountId === undefined ? ["selected"] : ["selected", "properties"];

/**
 * The match reached nothing, so committing it would report a bulk action that
 * touched no mail. Reachable both from a predicate that matches nothing and from
 * a wizard restored by a reload, whose ticked rows did not come back with it.
 */
const EMPTY_MATCH =
	"This matches no messages, so there is nothing to do. Go back and change what it applies to.";

/** What the review's button does, after "You can". */
const commitWords = (verb: Verb, scope: RuleScope | undefined): string => {
	if (verb === "junk") return "mark these as junk";
	if (verb === "markRead") return "mark these read";
	if (verb !== "organize") return verb;
	return scope === "once" ? "apply this" : "save";
};

/** A clause chip that was added but never filled in. The rule editor has no equivalent — it holds its draft until the value is typed. */
const INCOMPLETE_CLAUSE = "Fill in every property, or take the empty one off.";
const NO_DESTINATION = "Pick a destination first.";
const NO_SCOPE = "Choose one of the three first.";

/**
 * What the step is still missing, or `undefined` when it is answered. Nothing
 * disables: Continue stays pressable and dimmed, and pressing it says this.
 *
 * Every gap the rule editor also has says it in the rule editor's words
 * (`ruleBlockedCopy`), so the two surfaces cannot drift. Only the three gaps
 * that exist because the wizard asks one question per screen are its own.
 *
 * A `HasWords` clause is only readable by the index-time matcher, so a one-time
 * apply cannot serve it. That is stated on the scope step rather than by
 * refusing the clause on the step that offered it.
 */
export const stepBlockedReason = (
	step: StepId,
	draft: WizardDraft,
	count: MatchCount,
	verb: Verb,
): string | undefined => {
	if (step === "properties") {
		if (draft.clauses.length === 0) return ruleBlockedCopy.noMatch;
		if (draft.clauses.some((clause) => clause.value.trim() === "")) {
			return INCOMPLETE_CLAUSE;
		}
		return undefined;
	}
	if (step === "folder") {
		return draft.moveMailboxId ? undefined : NO_DESTINATION;
	}
	if (step === "rule") {
		if (!draft.scope) return NO_SCOPE;
		const missingPredicate = missingPredicateReason(draft);
		if (missingPredicate) return missingPredicate;
		if (draft.scope === "once" && unreadableDraftClauses(draft).length > 0) {
			return ruleBlockedCopy.bodyTextOnce;
		}
		if (draft.scope === "until" && !draft.until?.trim()) {
			return ruleBlockedCopy.noUntilDate;
		}
		return undefined;
	}
	if (step === "name" && !draft.name?.trim()) return ruleBlockedCopy.unnamed;
	if (step === "review") {
		const missingPredicate = missingPredicateReason(draft);
		if (missingPredicate) return missingPredicate;
		if (count.status === "uncounted") return undefined;
		if (count.status === "ready" && count.count === 0 && !count.stale) {
			return EMPTY_MATCH;
		}
		return previewSettledReason(count, commitWords(verb, draft.scope));
	}
	return undefined;
};

/**
 * Where the run step lands. Two of these never reach a job: a back-apply whose
 * request never started, and a create that failed outright.
 *
 * `backApplyFailed` and `runStopped` are two different endings and must not be
 * confused. A back-apply that failed was run by the server, which reports how
 * many messages it could not apply the rule to. A run that stopped hit an
 * infrastructure failure part-way: the batches it never reached were never
 * sent, so nothing rejected them and nothing happened to them.
 */
export type RunState =
	| "saving"
	| "backApplyRunning"
	| "backApplyComplete"
	| "backApplyFailed"
	| "backApplyStartFailed"
	| "backApplyRestartFailed"
	| "statusUnknown"
	| "runStopped"
	| "commitFailed";

/** What an empty sample says, so it never reads as a blank. */
export const SAMPLE_EMPTY_COPY =
	"Nothing matches this yet. Widen a property, or match on a different one.";

export interface RunOutcome {
	state: RunState;
	verb: Verb;
	scope?: RuleScope;
	/** How many messages the match reached. */
	matched: number;
	/** How many of them the action has covered so far. */
	applied: number;
	/** How many the mail server rejected, or a finished delete left alone. */
	failed: number;
	/**
	 * Why the commit never started, when sending the same one again cannot get
	 * past it — no Junk folder appointed, no destination chosen. The ending states
	 * this in place of the generic one and offers no retry, because the identical
	 * commit fails identically (#522).
	 *
	 * On a saved rule's pass it is why ticked mail in other folders was not sent.
	 */
	failureReason?: string;
	/**
	 * What the server said when it refused a call. The same commit can work later.
	 * While a saved rule's pass goes on, it is about ticked mail in other folders.
	 */
	refusal?: string;
	/**
	 * The call that failed may have worked: no answer came, or an error halfway.
	 * While a saved rule's pass goes on, it is the move of ticked mail in other folders.
	 */
	unconfirmed?: boolean;
	/** All mail of a second try to erase was in Trash, so that is where it is gone from. */
	wasInTrash?: boolean;
	/**
	 * How many messages past this pass may still match. The mail server takes a
	 * match in passes, and counts what is left before the rule reads it, so fewer
	 * may be left.
	 */
	remaining?: number;
}

export interface RunCopy {
	/** The header title. Names the verb while the job runs, then reads as an ending. */
	screenTitle: string;
	title: string;
	detail: string;
	/** What became of ticked mail that this run left out, in a paragraph of its own. */
	leftAlone?: string;
	tone: "progress" | "warning" | "danger";
	/** The pass over existing mail is under way or finished, so it has a bar. */
	showProgress: boolean;
	/** Leaves the wizard. Never absent — there is always a way out. */
	dismissLabel: string;
	/**
	 * What ending the run is called, on a state where a run is in flight. Whether
	 * this one can be ended at all is the caller's answer — a server-side pass
	 * runs to its own end — so the control appears only alongside
	 * `RunStepProps.onCancelRun`.
	 */
	cancelLabel?: string;
	/** Offers the part that did not happen again. Absent when nothing is outstanding. */
	retryLabel?: string;
	/** Heads the list of messages the mail server rejected. */
	failureListLabel: string;
}

/**
 * What the run screen says. A saved rule and a one-off run end differently: the
 * rule keeps working on mail that has not arrived yet, and its pass over the
 * mail already in the mailbox can fail on its own without taking the rule down
 * with it.
 */
export const runCopy = ({
	state,
	verb,
	scope,
	matched,
	applied,
	failed,
	failureReason,
	refusal,
	unconfirmed,
	wasInTrash,
	remaining = 0,
}: RunOutcome): RunCopy => {
	const { label, present, past } = verbCopy(verb);
	const [appliedCount, matchedCount, failedCount] = [
		applied,
		matched,
		failed,
	].map((count) => count.toLocaleString());
	const done = past.toLowerCase();
	const standing = scope === "standing" || scope === "until";
	const inFlight =
		state === "saving" ||
		state === "backApplyRunning" ||
		state === "statusUnknown";
	// A pass can fail as a whole, without naming a message it rejected.
	const reached =
		failed > 0
			? `${appliedCount} of ${matchedCount} ${done} · the mail server rejected ${failedCount}`
			: `${appliedCount} ${done} before the run stopped`;
	const more =
		remaining > 0 ? ` Up to ${remaining.toLocaleString()} more may match.` : "";
	const ruleStands = standing
		? " The rule itself is saved and keeps working on new mail."
		: "";
	const retryFailed =
		failed > 0
			? `Retry ${failedCount}${remaining > 0 ? " and continue" : ""}`
			: "Try again";
	const leftAlone = (): string | undefined => {
		if (inFlight && refusal !== undefined)
			return `Mail you ticked in other folders wasn't moved. ${refusal} You can try again here when this is done.`;
		if (inFlight && unconfirmed)
			return "Remit isn't sure about the mail you ticked in other folders. The server didn't confirm its move, so some of it may not have moved. You can try again here when this is done.";
		if (failureReason === undefined) return undefined;
		return `Mail you ticked in other folders was left alone. ${failureReason} Then tick that mail again to move it.`;
	};
	const shared = {
		// A create that failed did not finish, so the header does not say it did.
		screenTitle: inFlight || state === "commitFailed" ? label : "Done",
		showProgress:
			state === "backApplyRunning" ||
			state === "backApplyComplete" ||
			state === "backApplyFailed" ||
			state === "backApplyRestartFailed" ||
			state === "statusUnknown" ||
			state === "runStopped",
		// Mail on its way when the run stopped may have gone through, unless the
		// server refused it.
		failureListLabel:
			state === "runStopped" && refusal === undefined
				? "Not confirmed"
				: `Not ${done}`,
		leftAlone: leftAlone(),
	};

	if (state === "saving") {
		return {
			...shared,
			title: standing ? "Saving rule…" : "Applying…",
			detail: "Nothing has been changed yet.",
			tone: "progress",
			dismissLabel: "Close",
		};
	}
	if (state === "backApplyRunning") {
		return {
			...shared,
			title: standing
				? "Rule saved. Moving the mail already in your mailbox…"
				: `${present} ${countedMessages(matched)}…`,
			detail: "This keeps running if you close the wizard.",
			tone: "progress",
			dismissLabel: "Close",
			cancelLabel: "Stop the run",
		};
	}
	if (state === "statusUnknown") {
		return {
			...shared,
			title: standing
				? "Rule saved. Its progress over your existing mail is unknown"
				: `${present} — progress unknown`,
			detail: standing
				? "The connection dropped, so the bar shows the last that was read. The pass runs on the mail server, and the rule keeps working on new mail either way. This keeps checking."
				: "The connection dropped, so the bar shows the last that was read. The run is on the mail server and carries on either way. This keeps checking.",
			tone: "warning",
			dismissLabel: "Close",
			retryLabel: "Check again",
		};
	}
	// A second try to erase mail that the first one may have erased.
	if (state === "backApplyComplete" && unconfirmed) {
		const gone = wasInTrash ? "no longer in Trash" : "no longer there";
		return {
			...shared,
			title: applied > 0 ? `${past} ${appliedCount}` : `This mail is ${gone}`,
			detail: `${applied > 0 ? `${appliedCount} of ${matchedCount} ${done}. The rest is ${gone}. ` : ""}The first try may have ${done} it already. If it was moved, Remit left it alone.`,
			tone: "warning",
			dismissLabel: "Done",
		};
	}
	if (state === "backApplyComplete" && failed > 0 && !standing) {
		return {
			...shared,
			title: applied > 0 ? `${past} ${appliedCount}` : `Nothing was ${done}`,
			detail: `${applied > 0 ? `${appliedCount} of ${matchedCount} ${done}. The rest` : "The mail"} was moved or changed in the meantime, so Remit left it alone. If you still want to, do it again from the folder it is in now.`,
			tone: "warning",
			dismissLabel: "Done",
		};
	}
	// A run that covered everything closes the wizard. This one left mail behind:
	// mail that was not where the request expected it, mail in other folders, or
	// what is past the end of the pass.
	if (state === "backApplyComplete") {
		return {
			...shared,
			title: standing
				? `Rule saved — ${applied < matched || shared.leftAlone ? "some mail stayed put" : "more mail may match"}`
				: `${past} ${appliedCount}`,
			detail: `${
				applied < matched
					? `${appliedCount} of ${matchedCount} ${done}. Remit left the rest alone.`
					: `${appliedCount} ${done}.`
			}${more} Your mail server is still catching up, so the list can lag behind.`,
			tone: "warning",
			dismissLabel: "Done",
			retryLabel: remaining > 0 ? "Continue" : undefined,
		};
	}
	if (state === "backApplyFailed") {
		return {
			...shared,
			title: standing
				? "Rule saved — some mail stayed put"
				: `Not everything was ${done}`,
			detail: `${reached}.${more}${ruleStands}`,
			tone: "warning",
			dismissLabel: "Close",
			retryLabel: retryFailed,
		};
	}
	if (state === "runStopped") {
		const inDoubt = unconfirmed
			? "The rest may have moved too."
			: "The rest stayed where it was, apart from any mail already on its way when the run stopped.";
		// Only a saved rule can have both: its ticked mail was refused, and the pass
		// over the rest may have started.
		const refused = unconfirmed
			? `The mail below wasn't moved. ${refusal} ${inDoubt}`
			: `The rest stayed where it was. ${refusal}`;
		return {
			...shared,
			title: !standing
				? `Stopped after ${appliedCount}`
				: unconfirmed
					? "Rule saved — Remit isn't sure about the rest"
					: "Rule saved — some mail stayed put",
			detail: standing
				? `${failed > 0 ? `${appliedCount} of ${matchedCount}` : appliedCount} ${done}. ${refusal === undefined ? inDoubt : refused}${more}${ruleStands}`
				: `${appliedCount} of ${matchedCount} ${done}. ${refusal === undefined ? "The rest were not sent, apart from the ones already on their way when the run stopped — those may still have gone through." : refused}`,
			tone: "warning",
			dismissLabel: "Close",
			retryLabel: retryFailed,
		};
	}
	if (state === "backApplyRestartFailed") {
		return {
			...shared,
			title: unconfirmed
				? `${standing ? "Rule saved — " : ""}Remit isn't sure about the rest`
				: standing
					? "Rule saved — couldn't go on with the rest"
					: "Couldn't go on with the rest",
			detail: `${reached}${failed > 0 && !unconfirmed ? ", which are still where they were" : ""}.${more}${ruleStands}${unconfirmed ? " The server didn't confirm the next pass." : ""} ${refusal ?? "Check your connection and try again."}`,
			tone: "warning",
			dismissLabel: "Close",
			retryLabel: retryFailed,
		};
	}
	if (state === "backApplyStartFailed") {
		return {
			...shared,
			title: "Rule saved",
			detail: `New mail follows it automatically. ${
				unconfirmed
					? "Remit isn't sure the pass over the mail already in your mailbox started."
					: `The pass over the mail already in your mailbox never started.${refusal === undefined ? "" : ` ${refusal}`}`
			}`,
			tone: "warning",
			dismissLabel: "Not now",
			retryLabel: "Run it over existing mail",
		};
	}
	if (unconfirmed) {
		return {
			...shared,
			title: standing
				? "Remit isn't sure the rule is saved"
				: "Remit isn't sure this worked",
			detail: standing
				? "The server didn't confirm it. Try again looks for the rule first, and saves it only if it isn't there."
				: `The server didn't confirm it, so ${matched === 1 ? "the email" : "some mail"} may be ${done} already. Try again does only what is left${matched > 1 ? ` of these ${countedMessages(matched)}` : ""}.`,
			tone: "warning",
			dismissLabel: "Close",
			retryLabel: "Try again",
		};
	}
	// A stated reason is a failure the same commit cannot get past, so the way
	// out of it is the sentence rather than a retry that fails identically.
	return {
		...shared,
		leftAlone: undefined,
		title: standing
			? "Couldn't save the rule"
			: `Couldn't start ${label.toLowerCase()}`,
		detail:
			failureReason ??
			["Nothing has changed.", refusal].filter(Boolean).join(" "),
		tone: "danger",
		dismissLabel: failureReason === undefined ? "Not now" : "Close",
		retryLabel: failureReason === undefined ? "Try again" : undefined,
	};
};

/** One clause as words — `From "noreply@booking.com"`. */
export const clauseWords = (clause: RuleClause): string =>
	`${clauseFieldLabel(clause.field)} "${clause.value}"`;

/** Every clause as one sentence, joined by the word the operator reads as. */
export const clauseSentence = (
	clauses: readonly RuleClause[],
	operator: MatchOperator,
): string => clauses.map(clauseWords).join(` ${matchJoinWord(operator)} `);

const countedMessages = (count: number): string =>
	`${count.toLocaleString()} ${count === 1 ? "message" : "messages"}`;

/** What a match door is called, with the ticked count. */
export const matchDoorLabel = (
	mode: MatchDoor,
	selectedCount: number,
): string => {
	if (mode === "properties") return "Its properties";
	return selectedCount === 1
		? "This message"
		: `These ${countedMessages(selectedCount)}`;
};

/** One line saying what a match door actually does, so the choice is never a guess. */
export const matchDoorHint = (mode: MatchDoor): string =>
	mode === "selected"
		? "Only what you ticked in the list."
		: PROPERTIES_MATCH_HINT;

/**
 * What an escalated predicate covers, in the words the list already used to
 * escalate it — `matching "npm"`. Named where the doors would be, because a
 * search that reaches past the loaded rows has nothing left to widen.
 */
export const escalatedMatchLabel = (scope: string): string =>
	`Every message ${scope}`;

/** The fallback when the list hands over no words for its predicate. */
export const ESCALATED_SCOPE_FALLBACK = "the list is showing";

/** Why the escalated match step states one thing instead of offering three. */
export const ESCALATED_MATCH_HINT =
	"This covers every match found when you selected them, including the ones the list has not loaded. The search is already the match, so there is nothing to widen.";

export interface MatchDescription {
	mode: MatchMode;
	selectedCount: number;
	clauses: readonly RuleClause[];
	matchOperator: MatchOperator;
	/** What an escalated predicate covers, in the list's own words. */
	escalatedScope?: string;
	/**
	 * How many messages that is. Stated with the match rather than
	 * left to the sample's footer: an escalated selection is the one match whose
	 * size is the whole reason to look before it runs.
	 */
	escalatedCount?: number;
}

/** The match on the review screen's labelled list — short enough for one row. */
export const matchSummary = ({
	mode,
	selectedCount,
	clauses,
	matchOperator,
	escalatedScope,
}: MatchDescription): string => {
	if (mode === "escalated") {
		return escalatedMatchLabel(escalatedScope ?? ESCALATED_SCOPE_FALLBACK);
	}
	return mode === "properties"
		? clauseSentence(clauses, matchOperator)
		: matchDoorLabel(mode, selectedCount);
};

/** The match inside the review screen's one sentence, in the object position. */
export const matchPhrase = ({
	mode,
	selectedCount,
	clauses,
	matchOperator,
	escalatedScope,
	escalatedCount,
}: MatchDescription): string => {
	if (mode === "selected") return countedMessages(selectedCount);
	if (mode === "escalated") {
		const scope = escalatedScope ?? ESCALATED_SCOPE_FALLBACK;
		if (escalatedCount === 1) return `the one message ${scope}`;
		return escalatedCount === undefined
			? `every message ${scope}`
			: `all ${escalatedCount.toLocaleString()} messages ${scope}`;
	}
	if (clauses.length === 0) return "every message";
	return `every message where ${clauseSentence(clauses, matchOperator)}`;
};
