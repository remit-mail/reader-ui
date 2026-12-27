import type {
	RemitImapClassificationField,
	RemitImapClassificationPreset,
	RemitImapClassificationPresetId,
	RemitImapClassificationSettings,
	RemitImapClassificationTestResponse,
} from "@remit/api-http-client/types.gen.ts";
import {
	ClassificationPresetId,
	ClassificationValueSource,
} from "@remit/domain-enums";
import {
	Button,
	ButtonLink,
	ConfirmAction,
	Input,
	PasswordInput,
	Select,
	SelectContent,
	SelectGroup,
	SelectItem,
	SelectLabel,
	SelectTrigger,
	SelectValue,
} from "@remit/ui";
import { ExternalLink } from "@remit/ui/icons";
import { useEffect, useId, useRef, useState } from "react";
import {
	useClearClassification,
	useSaveClassification,
	useTestClassification,
} from "../../../hooks/useClassificationSettings";
import {
	draftForPreset,
	draftFromSettings,
	effectiveValue,
	groupPresets,
	hasSavedProvider,
	isKeyRequiredRefusal,
	needsBaseUrl,
	PASTE_KEY,
	type ProviderDraft,
	presetNote,
	providerSave,
	settingsSources,
	sourcesFor,
	switchingFrom,
	withSourceNote,
} from "../../../lib/classification";
import {
	canSignInAtOpenRouter,
	isConnectedToOpenRouter,
	OPEN_ROUTER_KEYS,
} from "../../../lib/open-router";
import {
	type ClassificationFailure,
	ClassificationFailureAlert,
} from "./ClassificationFailureAlert";
import { describedBy, Field } from "./Field";
import { OpenRouterForm } from "./OpenRouterForm";
import { TestOutcome } from "./TestOutcome";
import type { OpenRouter } from "./useOpenRouter";

type FocusTarget = RemitImapClassificationField | "Replace";

interface FieldError {
	field: RemitImapClassificationField;
	message: string;
}

interface PresetFormProps {
	preset: RemitImapClassificationPreset;
	settings: RemitImapClassificationSettings;
}

function PresetForm({ preset, settings }: PresetFormProps) {
	const save = useSaveClassification();
	const test = useTestClassification();
	const [draft, setDraft] = useState<ProviderDraft>(() =>
		draftForPreset(preset, settings),
	);
	const [fieldError, setFieldError] = useState<FieldError | null>(null);
	const [testResult, setTestResult] =
		useState<RemitImapClassificationTestResponse | null>(null);
	const [replacing, setReplacing] = useState(false);
	const [failure, setFailure] = useState<ClassificationFailure | null>(null);
	const [focusTarget, setFocusTarget] = useState<{
		target: FocusTarget;
	} | null>(null);

	const modelRef = useRef<HTMLInputElement>(null);
	const baseUrlRef = useRef<HTMLInputElement>(null);
	const keyRef = useRef<HTMLInputElement>(null);
	const replaceRef = useRef<HTMLButtonElement>(null);
	const ids = useId();
	const modelId = `${ids}-model`;
	const baseUrlId = `${ids}-base-url`;
	const keyId = `${ids}-key`;

	useEffect(() => {
		if (!focusTarget) return;
		const refs = {
			Model: modelRef,
			BaseUrl: baseUrlRef,
			ApiKey: keyRef,
			Replace: replaceRef,
		};
		refs[focusTarget.target].current?.focus();
	}, [focusTarget]);

	const sources = sourcesFor(settings, preset.presetId);
	const keySource = sources?.apiKey ?? ClassificationValueSource.Default;
	const keyInUse =
		preset.needsKey && keySource !== ClassificationValueSource.Default;
	const keyInherited = keySource === ClassificationValueSource.Deployment;
	const showKeyInput = preset.needsKey && (!keyInUse || replacing);
	const isOpenRouter = preset.presetId === ClassificationPresetId.OpenRouter;
	const shown: Record<RemitImapClassificationField, boolean> = {
		ApiKey: preset.needsKey,
		Model: !isOpenRouter,
		BaseUrl: !isOpenRouter,
	};
	const errorFor = (field: RemitImapClassificationField) =>
		fieldError?.field === field ? fieldError.message : undefined;
	const invalid = (field: RemitImapClassificationField) =>
		errorFor(field) !== undefined ||
		(testResult?.state === "Failed" && testResult.field === field);

	const focus = (target: FocusTarget) => setFocusTarget({ target });

	const edit = (
		field: RemitImapClassificationField,
		value: Partial<ProviderDraft>,
	) => {
		setDraft((current) => ({ ...current, ...value }));
		setTestResult((current) => (current?.state === "Passed" ? null : current));
		setFieldError((current) => (current?.field === field ? null : current));
	};

	const startReplace = () => {
		setReplacing(true);
		focus("ApiKey");
	};

	const cancelReplace = () => {
		setReplacing(false);
		setDraft((current) => ({ ...current, apiKey: "" }));
		setFieldError((current) => (current?.field === "ApiKey" ? null : current));
		focus("Replace");
	};

	const fixField = (field: RemitImapClassificationField) => {
		if (field === "ApiKey" && keyInUse) {
			startReplace();
			return;
		}
		focus(field);
	};

	const onSave = () => {
		const result = providerSave(draft, preset, settings);
		if (!result.ok) {
			setFieldError({ field: result.field, message: result.message });
			fixField(result.field);
			return;
		}
		setFailure(null);
		const wasReplacing = replacing;
		save.mutate(
			{ body: result.body },
			{
				onSuccess: () => {
					setDraft((current) => ({ ...current, apiKey: "" }));
					setReplacing(false);
					setFieldError(null);
					if (wasReplacing) focus("Replace");
				},
				onError: (error) => {
					if (isKeyRequiredRefusal(error)) {
						setFieldError({ field: "ApiKey", message: PASTE_KEY });
						fixField("ApiKey");
						return;
					}
					setFailure({ title: `${preset.label} was not saved`, error });
				},
			},
		);
	};

	const onTest = () => {
		if (test.isPending) return;
		setTestResult(null);
		setFailure(null);
		test.mutate(
			{
				body: {
					presetId: preset.presetId,
					model: draft.model.trim(),
					baseUrl: draft.baseUrl.trim(),
					apiKey: draft.apiKey.trim(),
				},
			},
			{
				onSuccess: setTestResult,
				onError: (error) =>
					setFailure({
						title: `The test of ${preset.label} did not run`,
						error,
					}),
			},
		);
	};

	const modelPlaceholder =
		effectiveValue(settings, preset.presetId, "model") ?? preset.defaultModel;
	const baseUrlPlaceholder =
		effectiveValue(settings, preset.presetId, "baseUrl") ??
		preset.defaultBaseUrl ??
		"http://localhost:11434/v1";
	const keyError = errorFor("ApiKey");

	return (
		<>
			{shown.Model && (
				<Field
					id={modelId}
					label="Model"
					hint={withSourceNote(
						`Empty uses ${modelPlaceholder}.`,
						sources?.model,
					)}
					error={errorFor("Model")}
				>
					<Input
						id={modelId}
						ref={modelRef}
						value={draft.model}
						placeholder={modelPlaceholder}
						autoComplete="off"
						spellCheck={false}
						aria-invalid={invalid("Model")}
						aria-describedby={describedBy(
							modelId,
							true,
							errorFor("Model") !== undefined,
						)}
						onChange={(event) => edit("Model", { model: event.target.value })}
					/>
				</Field>
			)}
			{shown.BaseUrl && (
				<Field
					id={baseUrlId}
					label="Base URL"
					hint={withSourceNote(
						"Remit's server calls this URL.",
						sources?.baseUrl,
					)}
					error={errorFor("BaseUrl")}
				>
					<Input
						id={baseUrlId}
						ref={baseUrlRef}
						type="url"
						inputMode="url"
						value={draft.baseUrl}
						placeholder={baseUrlPlaceholder}
						autoComplete="off"
						spellCheck={false}
						required={needsBaseUrl(preset)}
						aria-invalid={invalid("BaseUrl")}
						aria-describedby={describedBy(
							baseUrlId,
							true,
							errorFor("BaseUrl") !== undefined,
						)}
						onChange={(event) =>
							edit("BaseUrl", { baseUrl: event.target.value })
						}
					/>
				</Field>
			)}
			{keyInUse && !replacing && (
				<div>
					<p className="mb-1 text-xs font-medium text-muted-foreground">
						API key
					</p>
					<div className="flex flex-wrap items-center gap-x-3 gap-y-2">
						{keyInherited ? (
							<span
								className={
									invalid("ApiKey")
										? "text-dense text-destructive"
										: "text-dense text-muted-foreground"
								}
							>
								provided by the deployment
							</span>
						) : (
							<span
								className={
									invalid("ApiKey")
										? "text-dense text-destructive"
										: "text-dense text-foreground"
								}
							>
								set
							</span>
						)}
						<span className="flex-1" />
						<Button
							ref={replaceRef}
							variant="secondary"
							className="min-h-11"
							aria-invalid={invalid("ApiKey")}
							onClick={startReplace}
						>
							{keyInherited ? "Use your own key" : "Replace"}
						</Button>
					</div>
				</div>
			)}
			{showKeyInput && (
				<Field
					id={keyId}
					label={replacing ? "New API key" : "API key"}
					hint={
						replacing ? "The key in use stays until you press Save." : undefined
					}
					error={keyError}
				>
					<div className="flex items-center gap-2">
						<PasswordInput
							id={keyId}
							ref={keyRef}
							className="flex-1"
							value={draft.apiKey}
							placeholder={replacing ? "Paste the new key" : "Paste the key"}
							autoComplete="off"
							spellCheck={false}
							aria-invalid={invalid("ApiKey")}
							aria-describedby={describedBy(
								keyId,
								replacing,
								keyError !== undefined,
							)}
							onChange={(event) =>
								edit("ApiKey", { apiKey: event.target.value })
							}
							onKeyDown={(event) => {
								if (event.key === "Escape" && replacing) {
									event.preventDefault();
									event.stopPropagation();
									cancelReplace();
								}
							}}
						/>
						{replacing && (
							<Button
								variant="ghost"
								className="min-h-11"
								onClick={cancelReplace}
							>
								Cancel
							</Button>
						)}
					</div>
				</Field>
			)}
			{isOpenRouter && (
				<ButtonLink
					variant="link"
					className="min-h-11 justify-self-start px-0"
					href={OPEN_ROUTER_KEYS}
					target="_blank"
					rel="noopener noreferrer"
				>
					Make a key at OpenRouter
					<ExternalLink aria-hidden="true" />
				</ButtonLink>
			)}
			<div className="flex flex-wrap gap-2">
				<Button
					className="min-h-11"
					aria-disabled={save.isPending}
					onClick={() => {
						if (!save.isPending) onSave();
					}}
				>
					{save.isPending ? "Saving…" : "Save"}
				</Button>
				<Button
					variant="secondary"
					className="min-h-11"
					aria-disabled={test.isPending}
					aria-busy={test.isPending}
					onClick={onTest}
				>
					{test.isPending ? "Testing…" : "Test connection"}
				</Button>
			</div>
			<p
				aria-live="polite"
				className="text-dense text-muted-foreground empty:hidden"
			>
				{test.isPending ? `Sending one sample message to ${preset.label}` : ""}
			</p>
			{testResult && (
				<TestOutcome
					result={testResult}
					presetLabel={preset.label}
					fix={{ shown, onFix: fixField }}
				/>
			)}
			{failure && <ClassificationFailureAlert failure={failure} />}
		</>
	);
}

export interface ProviderCardProps {
	presets: RemitImapClassificationPreset[];
	settings: RemitImapClassificationSettings;
	openRouter: OpenRouter;
}

export function ProviderCard({
	presets,
	settings,
	openRouter,
}: ProviderCardProps) {
	const offered = presets.some(
		(entry) => entry.presetId === ClassificationPresetId.OpenRouter,
	)
		? ClassificationPresetId.OpenRouter
		: undefined;
	const [presetId, setPresetId] = useState(() =>
		openRouter.returned && offered
			? offered
			: (draftFromSettings(settings).presetId ?? offered),
	);
	const clear = useClearClassification();
	const [cleared, setCleared] = useState(0);
	const [clearFailure, setClearFailure] =
		useState<ClassificationFailure | null>(null);
	const presetFieldId = useId();
	const preset = presets.find((entry) => entry.presetId === presetId);
	const from = switchingFrom(settings, presetId, presets);
	const enabled = settings.state === "Configured" && settings.enabled;
	const connected = isConnectedToOpenRouter(settings);
	const signsIn =
		presetId === ClassificationPresetId.OpenRouter && canSignInAtOpenRouter();

	const pick = (next: RemitImapClassificationPresetId) => {
		setPresetId(next);
		if (next !== ClassificationPresetId.OpenRouter) openRouter.pickedOther();
	};

	const onClear = () => {
		setClearFailure(null);
		openRouter.disconnecting();
		clear.mutate(
			{},
			{
				onSuccess: (response) => {
					const saved = draftFromSettings(response.classification).presetId;
					setPresetId(saved ?? offered);
					setCleared((count) => count + 1);
					if (!saved && offered) openRouter.disconnected();
				},
				onError: (error) => {
					setClearFailure({
						title: connected
							? "OpenRouter was not disconnected"
							: "The provider settings were not cleared",
						error,
					});
				},
			},
		);
	};

	return (
		<section className="space-y-4">
			<div className="flex min-h-11 flex-wrap items-center gap-3">
				<h2 className="flex-1 text-xs font-semibold uppercase tracking-wider text-faint">
					Provider
				</h2>
				{hasSavedProvider(settings) &&
					!(from && presetId === ClassificationPresetId.OpenRouter) && (
						<ConfirmAction
							label={connected ? "Disconnect" : "Clear"}
							description={
								connected
									? "Disconnect OpenRouter? Remit deletes its key and sends OpenRouter no more mail. The key still exists at OpenRouter until you delete it there."
									: enabled
										? "Clear the provider settings? Classification is on. Clearing the provider switches it off, and new mail goes back to built-in rules. Every field returns to the deployment default."
										: "Clear the provider settings? Clearing the provider returns every field to the deployment default."
							}
							confirmLabel={connected ? "Disconnect" : "Clear"}
							destructive
							pending={clear.isPending}
							onConfirm={onClear}
						/>
					)}
			</div>
			{clearFailure && !openRouter.notice && (
				<ClassificationFailureAlert failure={clearFailure} />
			)}
			<Field
				id={presetFieldId}
				label="Provider"
				hint={preset ? presetNote(preset) : undefined}
			>
				<Select
					items={presets.map(({ presetId: value, label }) => ({
						value,
						label,
					}))}
					value={presetId ?? null}
					onValueChange={(next) => next !== null && pick(next)}
				>
					<SelectTrigger
						id={presetFieldId}
						className="w-full"
						aria-describedby={describedBy(
							presetFieldId,
							preset !== undefined,
							false,
						)}
					>
						<SelectValue placeholder="Choose a provider" />
					</SelectTrigger>
					<SelectContent>
						{groupPresets(presets).map((group) => (
							<SelectGroup key={group.group}>
								<SelectLabel>{group.label}</SelectLabel>
								{group.presets.map((entry) => (
									<SelectItem key={entry.presetId} value={entry.presetId}>
										{entry.label}
									</SelectItem>
								))}
							</SelectGroup>
						))}
					</SelectContent>
				</Select>
			</Field>
			{from && (
				<p className="text-dense text-warning">
					{signsIn ? "Connecting" : "Saving"} switches from {from.label}
					{settingsSources(settings).sources?.apiKey ===
					ClassificationValueSource.Saved
						? " and deletes its saved key."
						: "."}
				</p>
			)}
			{preset && signsIn && (
				<OpenRouterForm
					openRouter={openRouter}
					settings={settings}
					hintId={`${presetFieldId}-hint`}
				/>
			)}
			{preset && !signsIn && (
				<PresetForm
					key={`${preset.presetId}-${cleared}`}
					preset={preset}
					settings={settings}
				/>
			)}
		</section>
	);
}
