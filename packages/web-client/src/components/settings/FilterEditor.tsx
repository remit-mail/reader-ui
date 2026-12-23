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
	previewCountSummary,
	type RuleScope,
} from "@remit/ui";
import { CircleCheck, LoaderCircle } from "@remit/ui/icons";
import { useMemo, useRef, useState } from "react";
import { useCreateMailbox } from "../../hooks/useCreateMailbox";
import { useHoldUpdates } from "../../hooks/useHoldUpdates";
import { useCreateLabel } from "../../hooks/useLabels";
import { useOrganizeJob } from "../../hooks/useOrganizeJob";
import { useRulePreview } from "../../hooks/useRulePreview";
import { useUpdateFilter } from "../../hooks/useUpdateFilter";
import {
	buildUpdateFilterInput,
	filterToRule,
	ruleChangesPredicateOrAction,
	ruleChangesScopeOrExpiry,
} from "../../lib/organize/filter-edit-model";
import {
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
		setOfferReapply(rulesChanged);
		update.updateFilter(body);
	};

	const reapply = () => organizeJob.start(ruleToDraft(rule));

	if (organizeJob.isStarting || organizeJob.isRunning || organizeJob.isDone) {
		return (
			<ReapplyProgress
				progress={organizeJob.progress}
				isDone={organizeJob.isDone}
				onClose={onClose}
			/>
		);
	}

	if (update.isPending) return <SavingState />;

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
		if (!offerReapply) return <FilterUpdated onClose={onClose} />;
		return (
			<ReapplyOffer
				preview={previewCountSummary(preview)}
				blocked={preview.status !== "ready" || preview.stale === true}
				onReapply={reapply}
				onClose={onClose}
			/>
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
		<Empty>
			<EmptyHeader>
				<EmptyMedia variant="icon">
					<LoaderCircle className="animate-spin" />
				</EmptyMedia>
				<EmptyTitle>Saving changes…</EmptyTitle>
			</EmptyHeader>
		</Empty>
	);
}

function FilterUpdated({ onClose }: { onClose: () => void }) {
	return (
		<Empty>
			<EmptyHeader>
				<EmptyMedia variant="icon">
					<CircleCheck className="text-success" />
				</EmptyMedia>
				<EmptyTitle>Filter updated</EmptyTitle>
			</EmptyHeader>
			<EmptyContent>
				<Button onClick={onClose}>Done</Button>
			</EmptyContent>
		</Empty>
	);
}

function ReapplyOffer({
	preview,
	blocked,
	onReapply,
	onClose,
}: {
	preview: string;
	blocked: boolean;
	onReapply: () => void;
	onClose: () => void;
}) {
	return (
		<Empty>
			<EmptyHeader>
				<EmptyMedia variant="icon">
					<CircleCheck className="text-success" />
				</EmptyMedia>
				<EmptyTitle>Rule saved</EmptyTitle>
				<EmptyDescription>
					New mail follows the rule automatically. {preview} — move the mail
					already in your mailbox too?
				</EmptyDescription>
			</EmptyHeader>
			<EmptyContent className="flex-row justify-center">
				<Button onClick={onReapply} disabled={blocked}>
					Move existing mail
				</Button>
				<Button variant="ghost" onClick={onClose}>
					Not now
				</Button>
			</EmptyContent>
		</Empty>
	);
}

function ReapplyProgress({
	progress,
	isDone,
	onClose,
}: {
	progress: ReturnType<typeof useOrganizeJob>["progress"];
	isDone: boolean;
	onClose: () => void;
}) {
	if (!isDone)
		return (
			<Empty>
				<EmptyHeader>
					<EmptyMedia variant="icon">
						<LoaderCircle className="animate-spin" />
					</EmptyMedia>
					<EmptyTitle>Moving existing mail…</EmptyTitle>
				</EmptyHeader>
			</Empty>
		);
	if (progress.state === "Failed")
		return (
			<div className="p-6">
				<FailureAlert
					title="Move failed"
					error={
						progress.errorMessage || "Something went wrong. Please try again."
					}
				>
					<Button size="sm" variant="secondary" onClick={onClose}>
						Done
					</Button>
				</FailureAlert>
			</div>
		);
	return (
		<Empty>
			<EmptyHeader>
				<EmptyMedia variant="icon">
					<CircleCheck className="text-success" />
				</EmptyMedia>
				<EmptyTitle>Done</EmptyTitle>
				<EmptyDescription>
					{progress.appliedCount} of {progress.matchedCount} moved
					{progress.failedCount > 0 ? ` · ${progress.failedCount} failed` : ""}.
				</EmptyDescription>
			</EmptyHeader>
			<EmptyContent>
				<Button onClick={onClose}>Done</Button>
			</EmptyContent>
		</Empty>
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
				<Button size="sm" variant="ghost" onClick={onClose}>
					Not now
				</Button>
			</FailureAlert>
		</div>
	);
}
