import { zodResolver } from "@hookform/resolvers/zod";
import {
	accountDetailOperationsUpdateAccountMutation,
	accountOperationsCreateAccountMutation,
	accountOperationsTestConnectionMutation,
	configOperationsGetConfigQueryKey,
	syncOperationsTriggerSyncMutation,
} from "@remit/api-http-client/@tanstack/react-query.gen.ts";
import type { RemitImapAccountResponse } from "@remit/api-http-client/types.gen.ts";
import {
	Button,
	Checkbox,
	ComposeLanguageSetting,
	cn,
	FailureAlert,
	Field,
	FieldContent,
	FieldDescription,
	FieldError,
	FieldGroup,
	FieldLabel,
	formatErrorMessage,
	Input,
	PasswordInput,
	type ServerSecurity,
	ServerSecuritySelect,
	SidePanel,
	securityToApi,
	Textarea,
} from "@remit/ui";
import { Check, LoaderCircle, X } from "@remit/ui/icons";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useCallback, useEffect, useRef, useState } from "react";
import { type DefaultValues, useForm } from "react-hook-form";
import { z } from "zod";
import { useComposeLanguages } from "../../hooks/useComposeLanguages";
import { useHoldUpdates } from "../../hooks/useHoldUpdates";
import { useSignature } from "../../hooks/useSignature";
import { mayHaveHappened, whyItFailed } from "../../lib/error-classifier";
import {
	getPresetById,
	type ProviderPreset,
} from "../../lib/provider-presets.js";
import { invalidateSidebar } from "../../lib/sidebar";
import { mailSignInOf } from "../../lib/sign-in";
import { ProviderSelect } from "../ProviderSelect";
import {
	appendAppPasswordHint,
	changedServers,
	computeSmtpAutoFill,
	deriveSmtpHostFromImap,
	deriveUseDifferentSmtpCreds,
	isPasswordRequiredRefusal,
	passwordToAskFor,
} from "./account-form-helpers.js";

const securityOf = (tls?: boolean, startTls?: boolean): ServerSecurity => {
	if (tls) return "tls";
	return startTls ? "starttls" : "none";
};

const accountFormSchema = z.object({
	email: z.email(),
	displayName: z.string().optional(),
	username: z.string().optional(),
	password: z.string().optional(),
	imapHost: z.string().trim().min(1, "IMAP host is required"),
	imapPort: z.coerce.number<number>().int().min(1).max(65535),
	imapTls: z.boolean(),
	imapStartTls: z.boolean(),
	smtpHost: z.string().trim().optional(),
	smtpPort: z.coerce.number<number>().int().min(1).max(65535).optional(),
	smtpTls: z.boolean().optional(),
	smtpStartTls: z.boolean().optional(),
	smtpUsername: z.string().optional(),
	smtpPassword: z.string().optional(),
	useDifferentSmtpCreds: z.boolean().optional(),
});

type AccountFormData = z.infer<typeof accountFormSchema>;

const NEW_ACCOUNT: DefaultValues<AccountFormData> = {
	email: "",
	displayName: "",
	username: "",
	password: "",
	imapHost: "",
	imapPort: 993,
	imapTls: true,
	imapStartTls: false,
	smtpHost: "",
	smtpPort: 587,
	smtpTls: false,
	smtpStartTls: true,
	useDifferentSmtpCreds: false,
};

const formValuesOf = (
	account: RemitImapAccountResponse,
): DefaultValues<AccountFormData> => {
	const useDifferentSmtpCreds = deriveUseDifferentSmtpCreds(account);
	return {
		email: account.email,
		displayName: account.displayName || "",
		username: account.username || "",
		password: "",
		imapHost: account.imapHost,
		imapPort: account.imapPort,
		imapTls: account.imapTls,
		imapStartTls: account.imapStartTls,
		// Without a server these are only what the form proposes.
		smtpHost: account.smtpHost || "",
		smtpPort: account.smtpPort || 587,
		smtpTls: account.smtpHost ? account.smtpTls : false,
		smtpStartTls: account.smtpHost ? account.smtpStartTls : true,
		smtpUsername: useDifferentSmtpCreds ? account.smtpUsername : "",
		smtpPassword: "",
		useDifferentSmtpCreds,
	};
};

interface AccountFormPanelProps {
	isOpen: boolean;
	onClose: () => void;
	/** The form keeps what it opened with, so another account needs another `key`. */
	account?: RemitImapAccountResponse;
	focusSmtp?: boolean;
}

export const AccountFormPanel = ({
	isOpen,
	onClose,
	account,
	focusSmtp,
}: AccountFormPanelProps) => {
	useHoldUpdates(isOpen);
	const queryClient = useQueryClient();
	const isEditing = !!account;
	const waitsForPassword = account?.connectionState === "credentials_missing";

	// Selected provider preset (empty string = "Custom / other", manual entry)
	const [presetId, setPresetId] = useState("");
	// When a preset is selected its server fields are read-only until the
	// user opts into manual editing via the Advanced toggle.
	const [advancedOpen, setAdvancedOpen] = useState(false);
	const selectedPreset: ProviderPreset | undefined = getPresetById(presetId);
	const serversLocked = !!selectedPreset && !advancedOpen;

	const smtpSectionRef = useRef<HTMLElement | null>(null);

	const passwordRef = useRef<HTMLInputElement | null>(null);

	const form = useForm<AccountFormData>({
		resolver: zodResolver(accountFormSchema),
		defaultValues: account ? formValuesOf(account) : NEW_ACCOUNT,
	});
	const passwordField = form.register("password");
	const useDifferentSmtpCreds = form.watch("useDifferentSmtpCreds");
	const dropsSmtpLogin =
		form.formState.defaultValues?.useDifferentSmtpCreds &&
		!useDifferentSmtpCreds;

	const testMutation = useMutation({
		...accountOperationsTestConnectionMutation(),
	});

	const createMutation = useMutation({
		...accountOperationsCreateAccountMutation(),
		onSuccess: () => {
			queryClient.invalidateQueries({
				queryKey: configOperationsGetConfigQueryKey(),
			});
			void invalidateSidebar(queryClient);
			onClose();
		},
	});

	const triggerSync = useMutation(syncOperationsTriggerSyncMutation());

	const updateMutation = useMutation({
		...accountDetailOperationsUpdateAccountMutation(),
		// Offline it fails at once. Waiting would save it later, also after Cancel.
		networkMode: "always",
		onSuccess: (_saved, { path: { accountId }, body }) => {
			if (waitsForPassword && body.password)
				triggerSync.mutate({ path: { accountId } });
			onClose();
		},
		// After a lost answer too: the save may have arrived.
		onSettled: () => {
			queryClient.invalidateQueries({
				queryKey: configOperationsGetConfigQueryKey(),
			});
		},
	});

	const handleTestImap = () => {
		const values = form.getValues();
		const useStoredPassword = isEditing && !values.password;
		testMutation.mutate({
			body: {
				accountId: useStoredPassword ? account?.accountId : undefined,
				username: values.username || values.email,
				password: useStoredPassword ? undefined : values.password || undefined,
				imapHost: values.imapHost,
				imapPort: Number(values.imapPort),
				imapTls: values.imapTls,
				imapStartTls: values.imapStartTls,
			},
		});
	};

	const handleTestSmtp = () => {
		const values = form.getValues();
		const useStoredPassword = isEditing && !values.password;
		testMutation.mutate({
			body: {
				accountId: useStoredPassword ? account?.accountId : undefined,
				username: values.username || values.email,
				password: useStoredPassword ? undefined : values.password || undefined,
				imapHost: values.imapHost,
				imapPort: Number(values.imapPort),
				imapTls: values.imapTls,
				imapStartTls: values.imapStartTls,
				smtpHost: values.smtpHost || undefined,
				smtpPort: values.smtpPort ? Number(values.smtpPort) : undefined,
				smtpTls: values.smtpTls,
				smtpStartTls: values.smtpStartTls,
				smtpUsername: values.useDifferentSmtpCreds
					? values.smtpUsername
					: undefined,
				smtpPassword: values.useDifferentSmtpCreds
					? values.smtpPassword
					: undefined,
			},
		});
	};

	const handleSubmit = form.handleSubmit((values) => {
		// Validate password for new accounts
		if (!isEditing && !values.password) {
			form.setError("password", { message: "Password is required" });
			return;
		}

		const credentials = {
			email: values.email,
			displayName: values.displayName?.trim() || undefined,
			username: values.username || undefined,
			password: values.password || undefined,
			smtpUsername: values.useDifferentSmtpCreds
				? values.smtpUsername || undefined
				: undefined,
			smtpPassword: values.useDifferentSmtpCreds
				? values.smtpPassword || undefined
				: undefined,
		};

		if (account) {
			// Against what the form opened with: the account may be read again since.
			const servers = changedServers(values, form.formState.defaultValues);
			updateMutation.mutate(
				{
					path: { accountId: account.accountId },
					body: {
						...credentials,
						...(dropsSmtpLogin && { smtpUsername: "" }),
						...servers,
						// Only for somebody who came here to send mail. Another SMTP server
						// turns it on by itself.
						smtpEnabled:
							focusSmtp && values.smtpHost && !account.smtpEnabled
								? true
								: undefined,
						// An import leaves the account switched off until it has a password.
						isActive: waitsForPassword && values.password ? true : undefined,
					},
				},
				{
					onError: (error) => {
						if (!isPasswordRequiredRefusal(error)) return;
						const field = passwordToAskFor(
							servers,
							values.password,
							!!values.useDifferentSmtpCreds,
						);
						form.setError(
							field,
							{ message: formatErrorMessage(error) },
							{ shouldFocus: true },
						);
					},
				},
			);
			return;
		}

		const servers = {
			imapHost: values.imapHost,
			imapPort: values.imapPort,
			imapTls: values.imapTls,
			imapStartTls: values.imapStartTls,
			smtpHost: values.smtpHost || undefined,
			smtpPort: values.smtpPort,
			smtpTls: values.smtpTls,
			smtpStartTls: values.smtpStartTls,
			// A new account that has no SMTP server gets the one that belongs to its
			// IMAP server, so it can send mail (#196).
			...computeSmtpAutoFill(values),
		};
		createMutation.mutate({
			body: {
				...credentials,
				...servers,
				password: values.password as string,
			},
		});
	});

	const saveError = createMutation.error ?? updateMutation.error;
	const isSaving = createMutation.isPending || updateMutation.isPending;

	const {
		signature,
		setSignature,
		isSaving: isSignatureSaving,
	} = useSignature(account?.accountId);
	const [signatureText, setSignatureText] = useState(signature.plainText);

	const {
		languages,
		setLanguages,
		isSaving: isLanguagesSaving,
	} = useComposeLanguages(account?.accountId);

	const languagesSection = (
		<section>
			<h3 className="text-xs font-semibold text-faint uppercase tracking-wider mb-3">
				Writing languages
			</h3>
			<ComposeLanguageSetting
				value={languages}
				onChange={setLanguages}
				busy={isLanguagesSaving}
			/>
		</section>
	);

	useEffect(() => {
		setSignatureText(signature.plainText);
	}, [signature.plainText]);

	useEffect(() => {
		if (!isOpen || !focusSmtp) return;
		const el = smtpSectionRef.current;
		if (!el) return;
		const id = window.setTimeout(() => {
			el.scrollIntoView({ behavior: "smooth", block: "start" });
		}, 250);
		return () => window.clearTimeout(id);
	}, [isOpen, focusSmtp]);

	const handleSignatureBlur = useCallback(() => {
		if (signatureText !== signature.plainText) {
			setSignature(signatureText, signatureText);
		}
	}, [signatureText, signature.plainText, setSignature]);

	const handleSecurityChange = (type: ServerSecurity) => {
		const { tls, startTls } = securityToApi(type);
		form.setValue("imapTls", tls);
		form.setValue("imapStartTls", startTls);

		const currentPort = form.getValues("imapPort");
		const isDefaultPort = currentPort === 993 || currentPort === 143;
		if (isDefaultPort) form.setValue("imapPort", type === "tls" ? 993 : 143);
	};

	const handleSmtpSecurityChange = (type: ServerSecurity) => {
		const { tls, startTls } = securityToApi(type);
		form.setValue("smtpTls", tls);
		form.setValue("smtpStartTls", startTls);

		const currentPort = form.getValues("smtpPort");
		const isDefaultPort =
			currentPort === 465 || currentPort === 587 || currentPort === 25;
		if (isDefaultPort) {
			const port = type === "tls" ? 465 : type === "starttls" ? 587 : 25;
			form.setValue("smtpPort", port);
		}
	};

	const handlePrefillFromImap = () => {
		const imapHost = form.getValues("imapHost");
		form.setValue("smtpHost", deriveSmtpHostFromImap(imapHost));
		form.setValue("smtpTls", false);
		form.setValue("smtpStartTls", true);
		form.setValue("smtpPort", 587);
	};

	const handlePresetChange = (id: string) => {
		setPresetId(id);
		setAdvancedOpen(false);
		const preset = getPresetById(id);
		if (!preset) return;

		const imapSecurity = securityToApi(preset.imap.security);
		form.setValue("imapHost", preset.imap.host);
		form.setValue("imapPort", preset.imap.port);
		form.setValue("imapTls", imapSecurity.tls);
		form.setValue("imapStartTls", imapSecurity.startTls);

		const smtpSecurity = securityToApi(preset.smtp.security);
		form.setValue("smtpHost", preset.smtp.host);
		form.setValue("smtpPort", preset.smtp.port);
		form.setValue("smtpTls", smtpSecurity.tls);
		form.setValue("smtpStartTls", smtpSecurity.startTls);

		const email = form.getValues("email").trim();
		const username = form.getValues("username")?.trim();
		if (email && !username) form.setValue("username", email);
	};

	const presetHint = selectedPreset?.passwordHelp.text;
	const imapError = appendAppPasswordHint(
		testMutation.data?.imapError,
		presetHint,
	);
	const smtpError = appendAppPasswordHint(
		testMutation.data?.smtpError,
		presetHint,
	);

	const signatureSection = (
		<section>
			<h3 className="text-xs font-semibold text-faint uppercase tracking-wider mb-3">
				Signature
			</h3>
			<Field>
				<FieldLabel htmlFor="email-signature">Email Signature</FieldLabel>
				<Textarea
					id="email-signature"
					value={signatureText}
					onChange={(e) => setSignatureText(e.target.value)}
					onBlur={handleSignatureBlur}
					rows={5}
					placeholder="Enter your email signature..."
				/>
				<FieldDescription>
					{isSignatureSaving
						? "Saving signature..."
						: "This signature will be appended to new emails."}
				</FieldDescription>
			</Field>
		</section>
	);

	const signIn = account && mailSignInOf(account);

	// An account that signs in with a provider has no password or servers to
	// edit: show a read-only summary instead of the form.
	if (signIn) {
		return (
			<SidePanel
				open={isOpen}
				onClose={onClose}
				title="Edit Account"
				footer={
					<Button type="button" variant="secondary" onClick={onClose}>
						Close
					</Button>
				}
			>
				<div className="space-y-6">
					<section>
						<h3 className="text-xs font-semibold text-faint uppercase tracking-wider mb-3">
							{signIn.name} account
						</h3>
						<FieldGroup>
							<div className="rounded-md border border-border bg-muted px-3 py-2.5 text-dense text-muted-foreground">
								<span className="block text-xs font-medium uppercase tracking-wider text-faint mb-1">
									Email
								</span>
								<span className="text-foreground">{account?.email}</span>
							</div>
							<div className="rounded-md border border-border bg-muted px-3 py-2.5 text-dense text-muted-foreground">
								<span className="block text-xs font-medium uppercase tracking-wider text-faint mb-1">
									Authentication
								</span>
								<span className="text-foreground">
									Sign-in with {signIn.name}
								</span>
							</div>
							<p className="text-xs text-muted-foreground">
								Remit gets the server settings from {signIn.name}. When the
								sign-in ends, the account says so and you can sign in again.
							</p>
						</FieldGroup>
					</section>
					{signatureSection}
					{languagesSection}
				</div>
			</SidePanel>
		);
	}

	return (
		<SidePanel
			open={isOpen}
			onClose={onClose}
			title={isEditing ? "Edit Account" : "Add Account"}
			initialFocus={waitsForPassword ? passwordRef : undefined}
			footer={
				<>
					{saveError && !isPasswordRequiredRefusal(saveError) && (
						<FailureAlert
							title={
								mayHaveHappened(saveError)
									? "This page can't tell if the account was saved."
									: "Nothing was saved."
							}
							error={whyItFailed(saveError)}
						/>
					)}
					<Button type="button" variant="secondary" onClick={onClose}>
						Cancel
					</Button>
					<Button type="submit" form="account-form" disabled={isSaving}>
						{isSaving ? "Saving..." : "Save Account"}
					</Button>
				</>
			}
		>
			<form id="account-form" onSubmit={handleSubmit} className="space-y-6">
				{/* Account Information Section */}
				<section>
					<h3 className="text-xs font-semibold text-faint uppercase tracking-wider mb-3">
						Account Information
					</h3>
					<FieldGroup>
						<Field>
							<FieldLabel htmlFor="account-provider">Provider</FieldLabel>
							<ProviderSelect
								id="account-provider"
								value={presetId}
								onChange={handlePresetChange}
							/>
							<FieldDescription>
								Pick your email provider to fill in server settings
								automatically, or choose Custom to enter them by hand.
							</FieldDescription>
						</Field>
						<Field data-invalid={!!form.formState.errors.email}>
							<FieldLabel htmlFor="account-email">Email Address</FieldLabel>
							<Input
								id="account-email"
								{...form.register("email")}
								aria-invalid={!!form.formState.errors.email}
								placeholder="alice@example.com"
							/>
							<FieldError errors={[form.formState.errors.email]} />
						</Field>
						<Field>
							<FieldLabel htmlFor="account-displayName">
								Display name (optional)
							</FieldLabel>
							<Input
								id="account-displayName"
								{...form.register("displayName")}
								placeholder="Alice"
							/>
							<FieldDescription>
								What to call this account in Remit. Leave blank to use a name
								derived from the address.
							</FieldDescription>
						</Field>
						<Field>
							<FieldLabel htmlFor="account-username">Username</FieldLabel>
							<Input
								id="account-username"
								{...form.register("username")}
								placeholder="Same as email if empty"
							/>
						</Field>
						<Field data-invalid={!!form.formState.errors.password}>
							<FieldLabel htmlFor="account-password">Password</FieldLabel>
							<PasswordInput
								id="account-password"
								{...passwordField}
								ref={(input) => {
									passwordField.ref(input);
									passwordRef.current = input;
								}}
								aria-invalid={!!form.formState.errors.password}
								placeholder={
									isEditing &&
									!waitsForPassword &&
									!form.formState.errors.password
										? "Leave empty to keep current"
										: ""
								}
							/>
							<FieldError errors={[form.formState.errors.password]} />
							{waitsForPassword && (
								<FieldDescription>
									This account needs its password. Enter it here and save.
								</FieldDescription>
							)}
							{selectedPreset && (
								<FieldDescription>
									{selectedPreset.passwordHelp.text}{" "}
									<a
										href={selectedPreset.passwordHelp.url}
										target="_blank"
										rel="noopener noreferrer"
										className="text-primary hover:underline"
									>
										Get an app password
									</a>
								</FieldDescription>
							)}
						</Field>
					</FieldGroup>
				</section>

				{/* IMAP Settings */}
				<section>
					<div className="flex items-center justify-between mb-3">
						<h3 className="text-xs font-semibold text-faint uppercase tracking-wider">
							Incoming Mail (IMAP)
						</h3>
						{selectedPreset && (
							<Button
								variant="ghost"
								size="xs"
								onClick={() => setAdvancedOpen((v) => !v)}
								className="text-muted-foreground"
							>
								{advancedOpen ? "Use preset settings" : "Advanced"}
							</Button>
						)}
					</div>
					{serversLocked && (
						<p className="text-xs text-muted-foreground mb-3">
							Server settings are pre-filled for {selectedPreset?.label} and
							locked. Choose Advanced to edit them by hand.
						</p>
					)}
					<FieldGroup>
						<Field data-invalid={!!form.formState.errors.imapHost}>
							<FieldLabel htmlFor="imap-host">Server</FieldLabel>
							<Input
								id="imap-host"
								{...form.register("imapHost")}
								aria-invalid={!!form.formState.errors.imapHost}
								readOnly={serversLocked}
								placeholder="imap.example.com"
							/>
							<FieldError errors={[form.formState.errors.imapHost]} />
						</Field>
						<div className="grid grid-cols-2 gap-3">
							<Field>
								<FieldLabel htmlFor="imap-port">Port</FieldLabel>
								<Input
									id="imap-port"
									{...form.register("imapPort")}
									readOnly={serversLocked}
									type="number"
								/>
							</Field>
							<Field>
								<FieldLabel htmlFor="imap-security">Security</FieldLabel>
								<ServerSecuritySelect
									id="imap-security"
									disabled={serversLocked}
									value={securityOf(
										form.watch("imapTls"),
										form.watch("imapStartTls"),
									)}
									onChange={handleSecurityChange}
								/>
							</Field>
						</div>
						<Button
							type="button"
							variant="secondary"
							onClick={handleTestImap}
							disabled={testMutation.isPending}
							className="w-full"
						>
							{testMutation.isPending && (
								<LoaderCircle className="size-4 animate-spin" />
							)}
							{testMutation.isPending ? "Testing..." : "Test IMAP Connection"}
						</Button>
						{testMutation.data && (
							<div
								className={cn(
									"p-2 rounded-md text-dense",
									testMutation.data.imapSuccess
										? "tint [--c:var(--fabric-good)]"
										: "tint [--c:var(--fabric-bad)]",
								)}
							>
								{testMutation.data.imapSuccess ? (
									<Check className="inline size-4 mr-1" />
								) : (
									<X className="inline size-4 mr-1" />
								)}
								{testMutation.data.imapSuccess ? "IMAP Connected" : imapError}
							</div>
						)}
					</FieldGroup>
				</section>

				{/* SMTP Settings */}
				<section ref={smtpSectionRef} data-testid="smtp-section">
					<div className="flex items-center justify-between mb-3">
						<h3 className="text-xs font-semibold text-faint uppercase tracking-wider">
							Outgoing Mail (SMTP)
						</h3>
						{!serversLocked && (
							<Button
								variant="ghost"
								size="xs"
								onClick={handlePrefillFromImap}
								disabled={!form.watch("imapHost")}
								className="text-muted-foreground"
							>
								Pre-fill from IMAP
							</Button>
						)}
					</div>
					<FieldGroup>
						<Field>
							<FieldLabel htmlFor="smtp-host">Server</FieldLabel>
							<Input
								id="smtp-host"
								{...form.register("smtpHost")}
								readOnly={serversLocked}
								placeholder="smtp.example.com"
							/>
						</Field>
						<div className="grid grid-cols-2 gap-3">
							<Field>
								<FieldLabel htmlFor="smtp-port">Port</FieldLabel>
								<Input
									id="smtp-port"
									{...form.register("smtpPort")}
									readOnly={serversLocked}
									type="number"
								/>
							</Field>
							<Field>
								<FieldLabel htmlFor="smtp-security">Security</FieldLabel>
								<ServerSecuritySelect
									id="smtp-security"
									disabled={serversLocked}
									value={securityOf(
										form.watch("smtpTls"),
										form.watch("smtpStartTls"),
									)}
									onChange={handleSmtpSecurityChange}
								/>
							</Field>
						</div>
						<Field orientation="horizontal">
							<Checkbox
								id="smtp-different-credentials"
								aria-describedby="smtp-different-credentials-hint"
								checked={useDifferentSmtpCreds}
								onCheckedChange={(checked) =>
									form.setValue("useDifferentSmtpCreds", checked)
								}
							/>
							<FieldContent>
								<FieldLabel
									htmlFor="smtp-different-credentials"
									className="w-full"
								>
									Use different credentials for SMTP
								</FieldLabel>
								{dropsSmtpLogin && (
									<FieldDescription
										id="smtp-different-credentials-hint"
										role="status"
									>
										Saving removes the SMTP username and password. Sending then
										uses the username and password of this account.
									</FieldDescription>
								)}
							</FieldContent>
						</Field>
						{useDifferentSmtpCreds && (
							<>
								<Field>
									<FieldLabel htmlFor="smtp-username">SMTP Username</FieldLabel>
									<Input
										id="smtp-username"
										{...form.register("smtpUsername")}
									/>
								</Field>
								<Field data-invalid={!!form.formState.errors.smtpPassword}>
									<FieldLabel htmlFor="smtp-password">SMTP Password</FieldLabel>
									<PasswordInput
										id="smtp-password"
										{...form.register("smtpPassword")}
										aria-invalid={!!form.formState.errors.smtpPassword}
										placeholder={
											isEditing &&
											!waitsForPassword &&
											!form.formState.errors.smtpPassword
												? "Leave empty to keep current"
												: ""
										}
									/>
									<FieldError errors={[form.formState.errors.smtpPassword]} />
									{waitsForPassword && (
										<FieldDescription>
											Sending mail has a login of its own.
										</FieldDescription>
									)}
								</Field>
							</>
						)}
						<Button
							type="button"
							variant="secondary"
							onClick={handleTestSmtp}
							disabled={testMutation.isPending || !form.watch("smtpHost")}
							className="w-full"
						>
							{testMutation.isPending && (
								<LoaderCircle className="size-4 animate-spin" />
							)}
							{testMutation.isPending ? "Testing..." : "Test SMTP Connection"}
						</Button>
						{testMutation.data?.smtpSuccess !== undefined && (
							<div
								className={cn(
									"p-2 rounded-md text-dense",
									testMutation.data.smtpSuccess
										? "tint [--c:var(--fabric-good)]"
										: "tint [--c:var(--fabric-bad)]",
								)}
							>
								{testMutation.data.smtpSuccess ? (
									<Check className="inline size-4 mr-1" />
								) : (
									<X className="inline size-4 mr-1" />
								)}
								{testMutation.data.smtpSuccess ? "SMTP Connected" : smtpError}
							</div>
						)}
					</FieldGroup>
				</section>

				{isEditing && signatureSection}
				{isEditing && languagesSection}
			</form>
		</SidePanel>
	);
};
