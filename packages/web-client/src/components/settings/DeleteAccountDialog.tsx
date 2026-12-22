import {
	meOperationsCreateExportMutation,
	meOperationsDeleteMeMutation,
} from "@remit/api-http-client/@tanstack/react-query.gen.ts";
import {
	Button,
	Dialog,
	Field,
	FieldError,
	FieldLabel,
	Input,
} from "@remit/ui";
import { Download, TriangleAlert, X } from "@remit/ui/icons";
import { useMutation } from "@tanstack/react-query";
import { useState } from "react";
import { useAuthProvider } from "../../auth/provider";
import { formatErrorDetail } from "../ui/error-banners";

interface DeleteAccountDialogProps {
	open: boolean;
	onClose: () => void;
}

interface DeleteAccountDialogViewProps extends DeleteAccountDialogProps {
	accountEmail: string;
	signOut: () => void | Promise<void>;
}

function DeleteAccountDialogView({
	open,
	onClose,
	accountEmail,
	signOut,
}: DeleteAccountDialogViewProps) {
	const [confirmEmail, setConfirmEmail] = useState("");
	const [mismatch, setMismatch] = useState(false);
	const [deleted, setDeleted] = useState(false);

	const mutation = useMutation({
		...meOperationsDeleteMeMutation(),
		onSuccess: () => {
			setDeleted(true);
			setTimeout(() => signOut(), 2000);
		},
	});

	const exportMutation = useMutation(meOperationsCreateExportMutation());

	const handleClose = () => {
		if (mutation.isPending) return;
		setConfirmEmail("");
		setMismatch(false);
		setDeleted(false);
		mutation.reset();
		exportMutation.reset();
		onClose();
	};

	const handleDelete = () => {
		if (confirmEmail.trim().toLowerCase() !== accountEmail.toLowerCase()) {
			setMismatch(true);
			return;
		}
		setMismatch(false);
		mutation.mutate({ body: { confirmEmail: confirmEmail.trim() } });
	};

	return (
		<Dialog open={open} onClose={handleClose} title="Delete your Remit account">
			<header className="flex items-center gap-2 border-b border-border px-5 py-3">
				<TriangleAlert className="size-4 shrink-0 text-destructive" />
				<span className="flex-1 text-dense font-semibold text-foreground">
					Delete your Remit account
				</span>
				<Button
					variant="ghost"
					size="sm"
					icon={<X className="size-3.5" />}
					onClick={handleClose}
					aria-label="Cancel"
				/>
			</header>

			{deleted ? (
				<div className="px-5 py-6 text-dense text-muted-foreground">
					<p className="font-medium text-foreground">
						Account deletion scheduled.
					</p>
					<p className="mt-1">
						Your data will be erased shortly. Signing you out…
					</p>
				</div>
			) : (
				<>
					<div className="space-y-4 px-5 py-4 text-dense text-muted-foreground">
						<p>This permanently erases everything Remit holds for you:</p>
						<ul className="space-y-1.5 text-xs">
							<li className="flex gap-2">
								<span className="text-destructive">•</span>
								All connected accounts disconnected and access tokens revoked.
							</li>
							<li className="flex gap-2">
								<span className="text-destructive">•</span>
								Synced mail cache and search index.
							</li>
							<li className="flex gap-2">
								<span className="text-destructive">•</span>
								AI history and insights.
							</li>
							<li className="flex gap-2">
								<span className="text-destructive">•</span>
								Preferences and rules.
							</li>
						</ul>

						<div className="rounded-md border border-border bg-muted px-3 py-2 text-xs">
							<strong className="text-foreground">
								Your mail at Gmail / IMAP is not deleted.
							</strong>{" "}
							This only removes Remit's copy and its access — the mail stays in
							your provider mailboxes.
						</div>

						<div className="text-xs">
							<button
								type="button"
								onClick={() => exportMutation.mutate({})}
								aria-busy={exportMutation.isPending}
								className="inline-flex items-center gap-1.5 font-medium text-primary hover:underline"
							>
								<Download className="size-3.5" />
								{exportMutation.isPending
									? "Requesting export…"
									: "Export my data first"}
							</button>
							{exportMutation.isSuccess && (
								// biome-ignore lint/a11y/useSemanticElements: <p> with role="status" preserves block layout; <output> is inline
								<p className="mt-1.5 text-muted-foreground" role="status">
									Export requested. We'll prepare a ZIP of your mail — find it
									under your data exports when it's ready.
								</p>
							)}
							{exportMutation.isError && (
								<p className="mt-1.5 text-destructive" role="alert">
									{formatErrorDetail(exportMutation.error) ??
										"The export could not start: no error message was returned."}
								</p>
							)}
						</div>

						<Field data-invalid={mismatch}>
							<FieldLabel
								htmlFor="confirm-remit-email"
								className="block text-foreground"
							>
								Type{" "}
								<span className="font-mono text-muted-foreground">
									{accountEmail}
								</span>{" "}
								to confirm
							</FieldLabel>
							<Input
								id="confirm-remit-email"
								type="email"
								placeholder={accountEmail}
								value={confirmEmail}
								onChange={(e) => {
									setConfirmEmail(e.target.value);
									if (mismatch) setMismatch(false);
									if (mutation.isError) mutation.reset();
								}}
								autoComplete="off"
								aria-invalid={mismatch}
							/>
							{mismatch && (
								<FieldError>
									That doesn't match your account email. Type it exactly to
									confirm.
								</FieldError>
							)}
							{mutation.isError && (
								<FieldError>
									{mutation.error instanceof Error
										? mutation.error.message
										: "Something went wrong. Please try again."}
								</FieldError>
							)}
						</Field>
					</div>

					<footer className="flex items-center justify-end gap-2 border-t border-border px-5 py-3">
						<Button variant="secondary" size="sm" onClick={handleClose}>
							Cancel
						</Button>
						<Button
							variant="danger"
							size="sm"
							onClick={handleDelete}
							aria-busy={mutation.isPending}
						>
							{mutation.isPending ? "Deleting…" : "Delete everything"}
						</Button>
					</footer>
				</>
			)}
		</Dialog>
	);
}

/**
 * Delete-account dialog. Safe to mount anywhere — `DangerZone` renders it
 * unconditionally on the settings/accounts route. Identity comes from the
 * composed auth provider's `Account` render-prop; when no session is active
 * (e2e / visual harness / signed out) it falls back to the view with an empty
 * identity and a no-op `signOut`.
 */
export function DeleteAccountDialog(props: DeleteAccountDialogProps) {
	const { Account } = useAuthProvider();
	return (
		<Account
			fallback={
				<DeleteAccountDialogView
					{...props}
					accountEmail=""
					signOut={() => {}}
				/>
			}
		>
			{({ email, signOut }) => (
				<DeleteAccountDialogView
					{...props}
					accountEmail={email ?? ""}
					signOut={signOut}
				/>
			)}
		</Account>
	);
}
