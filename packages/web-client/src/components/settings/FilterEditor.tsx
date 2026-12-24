import type { RemitImapFilterResponse } from "@remit/api-http-client/types.gen.ts";
import {
	Button,
	type ClauseEditState,
	type ClauseField,
	Empty,
	EmptyContent,
	EmptyDescription,
	EmptyHeader,
	EmptyMedia,
	EmptyTitle,
	FailureAlert,
	type FilterRule,
	FilterRuleEditor,
	type FolderTreeNode,
	type LabelOption,
	type MatchOperator,
	type PreviewCount,
	previewCountSummary,
	type RuleScope,
	SeverityAlert,
} from "@remit/ui";
import { CircleCheck, LoaderCircle } from "@remit/ui/icons";
import { useEffect, useMemo, useRef, useState } from "react";
import { useCreateMailbox } from "../../hooks/useCreateMailbox";
import { useHoldUpdates } from "../../hooks/useHoldUpdates";
import { useCreateLabel } from "../../hooks/useLabels";
import {
	type OrganizeJobFailure,
	useOrganizeJob,
} from "../../hooks/useOrganizeJob";
import { useRulePreview } from "../../hooks/useRulePreview";
import { useUpdateFilter } from "../../hooks/useUpdateFilter";
import { formatNumber } from "../../lib/format";
import {
	buildUpdateFilterInput,
	filterToRule,
	ruleChangesPredicateOrAction,
	ruleChangesScopeOrExpiry,
} from "../../lib/organize/filter-edit-model";
import {
	isEvaluablePredicate,
	normalizeClauseValue,
	rulePredicate,
	ruleToDraft,
	SUPPORTED_CLAUSE_FIELDS,
} from "../../lib/organize/rule-model";
import { formatErrorDetail } from "../ui/error-banners";

interface FilterEditorProps {
	accountId: string;
	filter: RemitImapFilterResponse;
	folders: readonly FolderTreeNode[];
	/** The provider hierarchy separator the destination tree nests on. */
	delimiter?: string;
	labels: LabelOption[];
	onClose: () => void;
}

/**
 * Editing a standing filter in the same chip editor the Organize surface uses
 * (RFC 038 D6). The row's persisted rule opens in the editor — clauses, match
 * operator, move action, scope, and expiry. Saving a predicate, action, scope, or expiry change bumps
 * `ruleChangedAt` and offers, never runs, a re-back-apply over existing mail;
 * a cosmetic rename does neither (RFC 034 Decision 3.2, reader #266). The
 * re-apply carries exactly the previewed predicate and is held behind the
 * same settled-count commit gate as creation.
 */
export function FilterEditor({
	accountId,
	filter,
	folders,
	delimiter,
	labels,
	onClose,
}: FilterEditorProps) {
	useHoldUpdates();
	const original = useMemo(() => filterToRule(filter), [filter]);
	const [rule, setRule] = useState<FilterRule>(original);
	const [clauseEdit, setClauseEdit] = useState<ClauseEditState | undefined>();
	const [offerReapply, setOfferReapply] = useState(false);
	const nextClauseId = useRef(0);

	const { count: preview } = useRulePreview(accountId, rulePredicate(rule));
	const update = useUpdateFilter(accountId, filter.filterId);
	const organizeJob = useOrganizeJob(accountId);
	const { createFolderIn } = useCreateMailbox(accountId);
	const { createLabel } = useCreateLabel(accountId);
	const onCreateLabel = async (name: string): Promise<LabelOption> => {
		const label = await createLabel(name);
		return { id: label.labelId, name: label.name, color: label.color };
	};

	const startAddClause = () =>
		setClauseEdit({
			mode: "add",
			draft: { field: SUPPORTED_CLAUSE_FIELDS[0], value: "" },
		});

	const startEditClause = (clauseId: string) => {
		const clause = rule.clauses.find((entry) => entry.id === clauseId);
		if (!clause) return;
		setClauseEdit({
			mode: "edit",
			clauseId,
			draft: { field: clause.field, value: clause.value },
		});
	};

	const changeDraftField = (field: ClauseField) =>
		setClauseEdit((edit) =>
			edit ? { ...edit, draft: { ...edit.draft, field } } : edit,
		);

	const changeDraftValue = (value: string) =>
		setClauseEdit((edit) =>
			edit ? { ...edit, draft: { ...edit.draft, value } } : edit,
		);

	const submitClause = () => {
		if (!clauseEdit) return;
		const field = clauseEdit.draft.field;
		const value = normalizeClauseValue(field, clauseEdit.draft.value);
		if (value === "") return;
		setRule((current) => {
			if (clauseEdit.mode === "edit" && clauseEdit.clauseId) {
				return {
					...current,
					clauses: current.clauses.map((clause) =>
						clause.id === clauseEdit.clauseId
							? { id: clause.id, field, value }
							: clause,
					),
				};
			}
			nextClauseId.current += 1;
			return {
				...current,
				clauses: [
					...current.clauses,
					{ id: `new-${nextClauseId.current}`, field, value },
				],
			};
		});
		setClauseEdit(undefined);
	};

	const removeClause = (clauseId: string) =>
		setRule((current) => ({
			...current,
			clauses: current.clauses.filter((clause) => clause.id !== clauseId),
		}));

	const changeMatchOperator = (matchOperator: MatchOperator) =>
		setRule((current) => ({ ...current, matchOperator }));

	const changeMove = (mailboxId: string) =>
		setRule((current) => ({
			...current,
			moveMailboxId: mailboxId || undefined,
		}));

	const changeLabel = (labelId: string) =>
		setRule((current) => ({
			...current,
			labelId: labelId || undefined,
		}));

	const changeName = (name: string) =>
		setRule((current) => ({ ...current, name }));

	const changeScope = (scope: RuleScope) =>
		setRule((current) => ({
			...current,
			scope,
			until: scope === "until" ? current.until : undefined,
		}));

	const changeUntil = (until: string) =>
		setRule((current) => ({ ...current, until }));

	const commit = () => {
		const rulesChanged =
			ruleChangesPredicateOrAction(rule, original) ||
			ruleChangesScopeOrExpiry(rule, original);
		const body = buildUpdateFilterInput(rule, original);
		if (Object.keys(body).length === 0) {
			onClose();
			return;
		}
		// The pass over existing mail can't read "has the words", so there is nothing
		// to offer.
		setOfferReapply(rulesChanged && isEvaluablePredicate(rulePredicate(rule)));
		update.updateFilter(body);
	};

	const reapply = () => organizeJob.start(ruleToDraft(rule));

	const { progress, failure } = organizeJob;
	// A count that failed, or that is still on its way, says nothing about the mail
	// that is there.
	const nothingToMove =
		preview.status === "ready" && !preview.stale && preview.count === 0;
	const finished =
		(update.isSuccess && (!offerReapply || nothingToMove)) ||
		(organizeJob.isDone &&
			progress.state !== "Failed" &&
			progress.failedCount === 0 &&
			progress.remainingCount === 0);
	useEffect(() => {
		if (finished) onClose();
	}, [finished, onClose]);

	if (organizeJob.isStarting || organizeJob.isRunning || organizeJob.isDone) {
		return (
			<ReapplyProgress
				progress={progress}
				isDone={organizeJob.isDone && !finished}
				failure={failure}
				onContinue={() =>
					organizeJob.start(ruleToDraft(rule), organizeJob.resumeFrom)
				}
				onCheckAgain={organizeJob.refreshStatus}
				onClose={onClose}
			/>
		);
	}

	if (failure?.kind === "startFailed") {
		return (
			<MoveNotStarted failure={failure} onRetry={reapply} onClose={onClose} />
		);
	}

	if (update.isPending || finished) return <SavingState />;

	if (update.isError) {
		return (
			<SaveError
				error={update.error}
				onRetry={update.reset}
				onClose={onClose}
			/>
		);
	}

	if (update.isSuccess) {
		return (
			<ReapplyOffer preview={preview} onReapply={reapply} onClose={onClose} />
		);
	}

	return (
		<FilterRuleEditor
			rule={rule}
			folders={folders}
			delimiter={delimiter}
			labels={labels}
			preview={preview}
			clauseFields={SUPPORTED_CLAUSE_FIELDS}
			persisted
			clauseEdit={clauseEdit}
			onStartAddClause={startAddClause}
			onStartEditClause={startEditClause}
			onRemoveClause={removeClause}
			onChangeDraftField={changeDraftField}
			onChangeDraftValue={changeDraftValue}
			onSubmitClause={submitClause}
			onCancelClause={() => setClauseEdit(undefined)}
			onChangeMatchOperator={changeMatchOperator}
			onChangeMove={changeMove}
			onCreateFolder={createFolderIn}
			onChangeLabel={changeLabel}
			onCreateLabel={onCreateLabel}
			onChangeName={changeName}
			onChangeScope={changeScope}
			onChangeUntil={changeUntil}
			onCommit={commit}
			onCancel={onClose}
		/>
	);
}

function SavingState() {
	return (
		<Empty className="flex-none">
			<EmptyHeader>
				<EmptyMedia variant="icon">
					<LoaderCircle className="animate-spin" />
				</EmptyMedia>
				<EmptyTitle>Saving changes…</EmptyTitle>
			</EmptyHeader>
		</Empty>
	);
}

function ReapplyOffer({
	preview,
	onReapply,
	onClose,
}: {
	preview: PreviewCount;
	onReapply: () => void;
	onClose: () => void;
}) {
	return (
		<Empty className="flex-none">
			<EmptyHeader>
				<EmptyMedia variant="icon">
					<CircleCheck className="text-success" />
				</EmptyMedia>
				<EmptyTitle>Rule saved</EmptyTitle>
				<EmptyDescription>
					New mail follows the rule automatically.{" "}
					{preview.status === "error"
						? "Remit couldn't count the mail already in your mailbox, so none of it has moved. Move it too?"
						: `${previewCountSummary(preview)} — move the mail already in your mailbox too?`}
				</EmptyDescription>
			</EmptyHeader>
			<EmptyContent className="flex-row justify-center">
				<Button className="min-h-11 desktop:min-h-8" onClick={onReapply}>
					Move existing mail
				</Button>
				<Button
					variant="ghost"
					className="min-h-11 desktop:min-h-8"
					onClick={onClose}
				>
					Not now
				</Button>
			</EmptyContent>
		</Empty>
	);
}

/** The rule is saved, and the pass over existing mail was refused or got no answer. */
function MoveNotStarted({
	failure: { error, unconfirmed },
	onRetry,
	onClose,
}: {
	failure: OrganizeJobFailure;
	onRetry: () => void;
	onClose: () => void;
}) {
	return (
		<div className="p-6">
			<SeverityAlert
				severity={unconfirmed ? "warning" : "error"}
				title={
					unconfirmed
						? "Rule saved — Remit isn't sure the move started"
						: "Rule saved — the move didn't start"
				}
				error={
					unconfirmed
						? "New mail follows the rule. The server didn't confirm the move of the mail you already have, so some of it may be moving. Try again does only what is left."
						: `New mail follows the rule. The mail you already have is where it was. ${formatErrorDetail(error) ?? ""}`
				}
				onRetry={onRetry}
				retryLabel="Try again"
			>
				<LeaveButton label="Not now" onClick={onClose} />
			</SeverityAlert>
		</div>
	);
}

function ReapplyProgress({
	progress,
	isDone,
	failure,
	onContinue,
	onCheckAgain,
	onClose,
}: {
	progress: ReturnType<typeof useOrganizeJob>["progress"];
	isDone: boolean;
	/**
	 * Why the next pass could not be started, with the counts of the one before.
	 * Or why the app can't read how far this one is.
	 */
	failure: OrganizeJobFailure | undefined;
	onContinue: () => void;
	onCheckAgain: () => void;
	onClose: () => void;
}) {
	if (!isDone && failure)
		return (
			<div className="p-6">
				<SeverityAlert
					severity="warning"
					title="Rule saved — its progress over your existing mail is unknown"
					error="Remit couldn't read how far the move is. It goes on without this screen, and the rule works on new mail either way. This keeps checking."
					onRetry={onCheckAgain}
					retryLabel="Check again"
				>
					<LeaveButton label="Close" onClick={onClose} />
				</SeverityAlert>
			</div>
		);
	if (!isDone)
		return (
			<Empty className="flex-none">
				<EmptyHeader>
					<EmptyMedia variant="icon">
						<LoaderCircle className="animate-spin" />
					</EmptyMedia>
					<EmptyTitle>Moving existing mail…</EmptyTitle>
				</EmptyHeader>
			</Empty>
		);
	const failed = progress.state === "Failed";
	const remaining = progress.remainingCount;
	const outcome = [
		`${formatNumber(progress.appliedCount)} of ${formatNumber(progress.matchedCount)} moved`,
		progress.failedCount > 0 &&
			` · ${formatNumber(progress.failedCount)} failed`,
		".",
		remaining > 0 && ` Up to ${formatNumber(remaining)} more may match.`,
	]
		.filter(Boolean)
		.join("");
	const ending = (): { title: string; reason?: string; isWarning?: true } => {
		if (failure?.kind === "restartFailed")
			return failure.unconfirmed
				? {
						title: "Remit isn't sure about the rest",
						reason: "The server didn't confirm the next pass.",
						isWarning: true,
					}
				: {
						title: "Couldn't go on with the rest",
						reason: formatErrorDetail(failure.error),
					};
		if (failed)
			return {
				title: "Move failed",
				reason: progress.errorMessage || "Something went wrong.",
			};
		if (progress.failedCount > 0)
			return {
				title: "Some mail stayed put",
				reason: progress.errorMessage,
				isWarning: true,
			};
		return { title: "More mail may match", isWarning: true };
	};
	const { title, reason, isWarning } = ending();
	const isRetry = failed || progress.failedCount > 0;
	return (
		<div className="p-6">
			<SeverityAlert
				severity={isWarning ? "warning" : "error"}
				title={title}
				error={[progress.matchedCount > 0 && outcome, reason]
					.filter(Boolean)
					.join(" ")}
			>
				<Button
					size="sm"
					className="min-h-11 desktop:min-h-7"
					onClick={onContinue}
				>
					{isRetry ? "Try again" : "Continue"}
				</Button>
				<LeaveButton label="Done" onClick={onClose} />
			</SeverityAlert>
		</div>
	);
}

/** Leaves an alert beside its other button. A ghost button takes the alert's red without a colour of its own. */
function LeaveButton({
	label,
	onClick,
}: {
	label: string;
	onClick: () => void;
}) {
	return (
		<Button
			size="sm"
			variant="ghost"
			className="min-h-11 text-foreground desktop:min-h-7"
			onClick={onClick}
		>
			{label}
		</Button>
	);
}

function SaveError({
	error,
	onRetry,
	onClose,
}: {
	error: unknown;
	onRetry: () => void;
	onClose: () => void;
}) {
	return (
		<div className="p-6">
			<FailureAlert
				title="Couldn't save changes"
				error={
					formatErrorDetail(error) ??
					"The filter save failed without an error message."
				}
				onRetry={onRetry}
				retryLabel="Try again"
			>
				<LeaveButton label="Not now" onClick={onClose} />
			</FailureAlert>
		</div>
	);
}
