import { configOperationsGetConfigOptions } from "@remit/api-http-client/@tanstack/react-query.gen.ts";
import type {
	RemitImapAccountResponse,
	RemitImapLabelColor,
	RemitImapLabelResponse,
} from "@remit/api-http-client/types.gen.ts";
import {
	Button,
	ConfirmPrompt,
	FailureAlert,
	Field,
	FieldLabel,
	Input,
	Skeleton,
} from "@remit/ui";
import { useQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import {
	LabelColorSelect,
	LabelsList,
} from "../../components/settings/LabelsList";
import { SettingsPage } from "../../components/settings/SettingsPage";
import { formatErrorDetail } from "../../components/ui/error-banners";
import {
	useCreateLabel,
	useDeleteLabel,
	useLabelList,
	useUpdateLabel,
} from "../../hooks/useLabels";
import { deleteLabelConfirmCopy } from "../../lib/organize/label-delete-copy";
import { mailAccountsOf } from "../../lib/sign-in";

export const Route = createFileRoute("/settings/labels")({
	component: LabelsSettings,
});

const labelsHelp = (
	<div className="space-y-3">
		<p>
			Labels mark mail without moving it — a message can carry any number of
			them alongside whichever folder it lives in.
		</p>
		<p>
			Use a label in a filter's action to have new (and existing) mail label
			itself automatically, or apply one to a selection directly from the
			mailbox.
		</p>
		<p>
			Deleting a label removes it from every message, and deletes every filter
			that applies it — the confirmation names how many.
		</p>
	</div>
);

/** Create a label for one account. A name, a color, and a create button. */
function NewLabel({ accountId }: { accountId: string }) {
	const { createLabel, isPending, isError, error } = useCreateLabel(accountId);
	const [name, setName] = useState("");
	const [color, setColor] = useState<RemitImapLabelColor>("Default");

	const handleCreate = () => {
		const trimmed = name.trim();
		if (trimmed === "") return;
		void createLabel(trimmed, color).then(
			() => {
				setName("");
				setColor("Default");
			},
			() => {
				/* The mutation error is rendered below. */
			},
		);
	};

	return (
		<div className="space-y-2 rounded-md border border-border bg-card p-3">
			<p className="text-dense font-medium text-foreground">New label</p>
			<div className="flex flex-col gap-2 sm:flex-row sm:items-end">
				<Field className="flex-1">
					<FieldLabel htmlFor="new-label-name">Name</FieldLabel>
					<Input
						id="new-label-name"
						aria-label="Label name"
						value={name}
						onChange={(event) => setName(event.target.value)}
						placeholder="e.g. Receipts"
						onKeyDown={(event) => {
							if (event.key === "Enter") {
								event.preventDefault();
								handleCreate();
							}
						}}
					/>
				</Field>
				<Field className="w-auto">
					<FieldLabel htmlFor="new-label-color">Color</FieldLabel>
					<LabelColorSelect
						id="new-label-color"
						label="Label color"
						value={color}
						onChange={setColor}
					/>
				</Field>
				<Button
					onClick={handleCreate}
					disabled={isPending || name.trim() === ""}
				>
					{isPending ? "Creating…" : "Create label"}
				</Button>
			</div>
			{isError && (
				<FailureAlert
					title={
						formatErrorDetail(error) ??
						"The label could not be created: no error message was returned."
					}
				/>
			)}
		</div>
	);
}

function AccountLabels({ account }: { account: RemitImapAccountResponse }) {
	const accountId = account.accountId;
	const { labels, isPending, isError, error, refetch } =
		useLabelList(accountId);
	const { updateLabel } = useUpdateLabel(accountId);
	const { deleteLabel, deletingLabelId } = useDeleteLabel(accountId);
	const [pendingDelete, setPendingDelete] = useState<RemitImapLabelResponse>();

	return (
		<section className="space-y-2">
			<h2 className="text-dense font-semibold text-foreground">
				{account.email}
			</h2>
			{isPending ? (
				<Skeleton
					className="h-16"
					aria-busy="true"
					aria-label={`Loading labels for ${account.email}`}
				/>
			) : isError ? (
				<FailureAlert
					title={`Couldn't load labels for ${account.email}`}
					error={error}
					onRetry={() => {
						refetch();
					}}
				/>
			) : (
				<LabelsList
					labels={labels}
					onRename={(labelId, name) => updateLabel(labelId, { name })}
					onRecolor={(labelId, color) =>
						updateLabel(labelId, {
							color: color as RemitImapLabelResponse["color"],
						})
					}
					onDelete={setPendingDelete}
					deletingLabelId={deletingLabelId}
				/>
			)}
			<NewLabel accountId={accountId} />
			{pendingDelete &&
				(() => {
					const copy = deleteLabelConfirmCopy(
						pendingDelete.name,
						pendingDelete.filterCount,
					);
					return (
						<ConfirmPrompt
							isOpen
							title={copy.title}
							description={copy.description}
							confirmLabel="Delete label"
							destructive
							isBusy={deletingLabelId === pendingDelete.labelId}
							onConfirm={() => {
								deleteLabel(pendingDelete.labelId);
								setPendingDelete(undefined);
							}}
							onCancel={() => setPendingDelete(undefined)}
						/>
					);
				})()}
		</section>
	);
}

function LabelsSettings() {
	const {
		data: config,
		isPending,
		isError,
		error,
		refetch,
	} = useQuery(configOperationsGetConfigOptions());

	return (
		<SettingsPage
			activeId="labels"
			title="Labels"
			description="Mark mail without moving it, per account."
			help={labelsHelp}
		>
			{isPending ? (
				<Skeleton
					className="h-24"
					aria-busy="true"
					aria-label="Loading accounts"
				/>
			) : isError ? (
				<FailureAlert
					title="Couldn't load accounts"
					error={error}
					onRetry={() => {
						refetch();
					}}
				/>
			) : mailAccountsOf(config).length === 0 ? (
				<p className="py-12 text-dense text-muted-foreground">
					No mail accounts configured.
				</p>
			) : (
				<div className="space-y-8">
					{mailAccountsOf(config).map((account) => (
						<AccountLabels key={account.accountId} account={account} />
					))}
				</div>
			)}
		</SettingsPage>
	);
}
