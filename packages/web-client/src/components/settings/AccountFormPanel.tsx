import { zodResolver } from "@hookform/resolvers/zod";
import {
	accountDetailOperationsUpdateAccountMutation,
	accountOperationsCreateAccountMutation,
	accountOperationsTestConnectionMutation,
	configOperationsGetConfigQueryKey,
} from "@remit/api-http-client/@tanstack/react-query.gen.ts";
import type { RemitImapAccountResponse } from "@remit/api-http-client/types.gen.ts";
import {
	Button,
	Checkbox,
	ComposeLanguageSetting,
	cn,
	Field,
	FieldDescription,
	FieldError,
	FieldGroup,
	FieldLabel,
	Input,
	PasswordInput,
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
	type ServerSecurity,
	SlidePanel,
	securityToApi,
	serverSecurityOptions,
	Textarea,
} from "@remit/ui";
import { Check, LoaderCircle, X } from "@remit/ui/icons";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useCallback, useEffect, useRef, useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { useComposeLanguages } from "../../hooks/useComposeLanguages";
import { useSignature } from "../../hooks/useSignature";
import {
	getPresetById,
	type ProviderPreset,
} from "../../lib/provider-presets.js";
import { invalidateSidebar } from "../../lib/sidebar";
import { ProviderSelect } from "../ProviderSelect";
import {
	appendAppPasswordHint,
	computeSmtpAutoFill,
	deriveSmtpHostFromImap,
} from "./account-form-helpers.js";

/**
 * True when the account authenticates via Microsoft OAuth — not a
 * password-based IMAP account. Used to hide irrelevant credential /
 * server fields and show a read-only summary instead.
 *
 * Exported for unit tests.
 */
export const isOAuthMicrosoftAccount = (
	account: Pick<RemitImapAccountResponse, "authType">,
): boolean => account.authType === "oauthMicrosoft";

/**
 * Derive the initial state of the "use different SMTP credentials" checkbox
 * from a persisted account. Returns true when the account stores an SMTP
 * username distinct from the IMAP username (i.e. the user previously opted
 * in to separate SMTP credentials).
 *
 * The API response intentionally omits the SMTP password, so `smtpUsername`
 * is the only available signal.
 */
export const deriveUseDifferentSmtpCreds = (
	account: Pick<RemitImapAccountResponse, "username"> & {
		smtpUsername?: string;
	},
): boolean => {
	const smtpUsername = account.smtpUsername?.trim();
	if (!smtpUsername) return false;
	return smtpUsername !== account.username;
};

const securityOf = (tls?: boolean, startTls?: boolean): ServerSecurity => {
	if (tls) return "tls";
	return startTls ? "starttls" : "none";
};

const accountFormSchema = z.object({
	email: z.email(),
	displayName: z.string().optional(),
	username: z.string().optional(),
	password: z.string().optional(),
	imapHost: z.string().min(1, "IMAP host is required"),
	imapPort: z.coerce.number<number>().int().min(1).max(65535),
	imapTls: z.boolean(),
	imapStartTls: z.boolean(),
	smtpHost: z.string().optional(),
	smtpPort: z.coerce.number<number>().int().min(1).max(65535).optional(),
	smtpTls: z.boolean().optional(),
	smtpStartTls: z.boolean().optional(),
	smtpUsername: z.string().optional(),
	smtpPassword: z.string().optional(),
	useDifferentSmtpCreds: z.boolean().optional(),
});

type AccountFormData = z.infer<typeof accountFormSchema>;

interface AccountFormPanelProps {
	isOpen: boolean;
	onClose: () => void;
	account?: RemitImapAccountResponse;
	focusSmtp?: boolean;
}

export const AccountFormPanel = ({
	isOpen,
	onClose,
	account,
	focusSmtp,
}: AccountFormPanelProps) => {
	const queryClient = useQueryClient();
	const isEditing = !!account;

	// Selected provider preset (empty string = "Custom / other", manual entry)
	const [presetId, setPresetId] = useState("");
	// When a preset is selected its server fields are read-only until the
	// user opts into manual editing via the Advanced toggle.
	const [advancedOpen, setAdvancedOpen] = useState(false);
	const selectedPreset: ProviderPreset | undefined = getPresetById(presetId);
	const serversLocked = !!selectedPreset && !advancedOpen;

	const smtpSectionRef = useRef<HTMLElement | null>(null);

	const form = useForm<AccountFormData>({
		resolver: zodResolver(accountFormSchema),
		defaultValues: {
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
		},
	});

	// Populate form when editing an existing account
	useEffect(() => {
		if (account) {
			const useDifferentSmtpCreds = deriveUseDifferentSmtpCreds(account);
			form.reset({
				email: account.email,
				displayName: account.displayName || "",
				username: account.username || "",
				password: "",
				imapHost: account.imapHost,
				imapPort: account.imapPort,
				imapTls: account.imapTls,
				imapStartTls: account.imapStartTls,
				smtpHost: account.smtpHost || "",
				smtpPort: account.smtpPort || 587,
				smtpTls: account.smtpTls || false,
				smtpStartTls: account.smtpStartTls || true,
				smtpUsername: useDifferentSmtpCreds ? account.smtpUsername || "" : "",
				smtpPassword: "",
				useDifferentSmtpCreds,
			});
		} else {
			form.reset({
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
			});
		}
	}, [account, form]);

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

	const updateMutation = useMutation({
		...accountDetailOperationsUpdateAccountMutation(),
		onSuccess: () => {
			queryClient.invalidateQueries({
				queryKey: configOperationsGetConfigQueryKey(),
			});
			onClose();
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

		// Safety net: when the user filled IMAP but left SMTP blank,
		// derive sensible SMTP defaults from the IMAP host so the account
		// can actually send mail. Only fills blanks — never overrides
		// values the user typed. See issue #196.
		const autoFill = computeSmtpAutoFill({
			imapHost: values.imapHost,
			smtpHost: values.smtpHost,
			smtpPort: values.smtpPort,
			smtpTls: values.smtpTls,
			smtpStartTls: values.smtpStartTls,
		});
		if (autoFill) {
			form.setValue("smtpHost", autoFill.smtpHost);
			form.setValue("smtpPort", autoFill.smtpPort);
			form.setValue("smtpTls", autoFill.smtpTls);
			form.setValue("smtpStartTls", autoFill.smtpStartTls);
		}

		const effectiveSmtpHost = autoFill?.smtpHost ?? values.smtpHost;
		const effectiveSmtpPort = autoFill?.smtpPort ?? values.smtpPort;
		const effectiveSmtpTls = autoFill?.smtpTls ?? values.smtpTls;
		const effectiveSmtpStartTls = autoFill?.smtpStartTls ?? values.smtpStartTls;

		const baseBody = {
			email: values.email,
			displayName: values.displayName?.trim() || undefined,
			username: values.username || undefined,
			imapHost: values.imapHost,
			imapPort: Number(values.imapPort),
			imapTls: values.imapTls,
			imapStartTls: values.imapStartTls,
			smtpHost: effectiveSmtpHost || undefined,
			smtpPort: effectiveSmtpPort ? Number(effectiveSmtpPort) : undefined,
			smtpTls: effectiveSmtpTls,
			smtpStartTls: effectiveSmtpStartTls,
			smtpUsername: values.useDifferentSmtpCreds
				? values.smtpUsername || undefined
				: undefined,
			smtpPassword: values.useDifferentSmtpCreds
				? values.smtpPassword || undefined
				: undefined,
		};

		if (isEditing && account) {
			const body = {
				...baseBody,
				password: values.password || undefined,
			};
			updateMutation.mutate({ path: { accountId: account.accountId }, body });
		} else {
			// Password is validated above for new accounts
			const body = {
				...baseBody,
				password: values.password as string,
			};
			createMutation.mutate({ body });
		}
	});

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

	const isOAuthAccount = account ? isOAuthMicrosoftAccount(account) : false;

	// OAuth Microsoft accounts: show a read-only summary panel instead of
	// the credential / server configuration form.
	if (isOAuthAccount && isEditing) {
		return (
			<SlidePanel
				isOpen={isOpen}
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
							Microsoft 365 Account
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
									Microsoft OAuth (XOAUTH2)
								</span>
							</div>
							<p className="text-xs text-muted-foreground">
								Server settings are managed automatically for Microsoft 365
								accounts. To update credentials, use the Reconnect button.
							</p>
						</FieldGroup>
					</section>
					{signatureSection}
					{languagesSection}
				</div>
			</SlidePanel>
		);
	}

	return (
		<SlidePanel
			isOpen={isOpen}
			onClose={onClose}
			title={isEditing ? "Edit Account" : "Add Account"}
			footer={
				<>
					<Button type="button" variant="secondary" onClick={onClose}>
						Cancel
					</Button>
					<Button
						type="submit"
						form="account-form"
						variant="primary"
						disabled={isSaving}
					>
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
								{...form.register("password")}
								aria-invalid={!!form.formState.errors.password}
								placeholder={isEditing ? "Leave empty to keep current" : ""}
							/>
							<FieldError errors={[form.formState.errors.password]} />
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
							<button
								type="button"
								onClick={() => setAdvancedOpen((v) => !v)}
								className="text-xs text-muted-foreground hover:text-foreground transition-colors"
							>
								{advancedOpen ? "Use preset settings" : "Advanced"}
							</button>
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
								<Select
									items={serverSecurityOptions}
									disabled={serversLocked}
									value={securityOf(
										form.watch("imapTls"),
										form.watch("imapStartTls"),
									)}
									onValueChange={(next) => next && handleSecurityChange(next)}
								>
									<SelectTrigger id="imap-security" className="w-full">
										<SelectValue />
									</SelectTrigger>
									<SelectContent>
										{serverSecurityOptions.map((option) => (
											<SelectItem key={option.value} value={option.value}>
												{option.label}
											</SelectItem>
										))}
									</SelectContent>
								</Select>
							</Field>
						</div>
						<Button
							type="button"
							variant="secondary"
							onClick={handleTestImap}
							disabled={testMutation.isPending}
							className="w-full"
							icon={
								testMutation.isPending ? (
									<LoaderCircle className="size-4 animate-spin" />
								) : undefined
							}
						>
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
							<button
								type="button"
								onClick={handlePrefillFromImap}
								disabled={!form.watch("imapHost")}
								className="text-xs text-muted-foreground hover:text-foreground transition-colors disabled:opacity-50"
							>
								Pre-fill from IMAP
							</button>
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
								<Select
									items={serverSecurityOptions}
									disabled={serversLocked}
									value={securityOf(
										form.watch("smtpTls"),
										form.watch("smtpStartTls"),
									)}
									onValueChange={(next) =>
										next && handleSmtpSecurityChange(next)
									}
								>
									<SelectTrigger id="smtp-security" className="w-full">
										<SelectValue />
									</SelectTrigger>
									<SelectContent>
										{serverSecurityOptions.map((option) => (
											<SelectItem key={option.value} value={option.value}>
												{option.label}
											</SelectItem>
										))}
									</SelectContent>
								</Select>
							</Field>
						</div>
						<Field orientation="horizontal">
							<Checkbox
								id="smtp-different-credentials"
								checked={form.watch("useDifferentSmtpCreds")}
								onCheckedChange={(checked) =>
									form.setValue("useDifferentSmtpCreds", checked)
								}
							/>
							<FieldLabel htmlFor="smtp-different-credentials">
								Use different credentials for SMTP
							</FieldLabel>
						</Field>
						{form.watch("useDifferentSmtpCreds") && (
							<>
								<Field>
									<FieldLabel htmlFor="smtp-username">SMTP Username</FieldLabel>
									<Input
										id="smtp-username"
										{...form.register("smtpUsername")}
									/>
								</Field>
								<Field>
									<FieldLabel htmlFor="smtp-password">SMTP Password</FieldLabel>
									<PasswordInput
										id="smtp-password"
										{...form.register("smtpPassword")}
									/>
								</Field>
							</>
						)}
						<Button
							type="button"
							variant="secondary"
							onClick={handleTestSmtp}
							disabled={testMutation.isPending || !form.watch("smtpHost")}
							className="w-full"
							icon={
								testMutation.isPending ? (
									<LoaderCircle className="size-4 animate-spin" />
								) : undefined
							}
						>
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
		</SlidePanel>
	);
};
