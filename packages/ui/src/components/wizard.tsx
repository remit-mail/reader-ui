import { type ReactNode, useId, useState } from "react";
import { Check } from "../icons.js";
import { cn } from "../lib/cn.js";
import {
	type ServerSecurity,
	serverSecurityOptions,
} from "../lib/server-security.js";
import { Badge, type BadgeProps } from "./badge.js";
import { Card } from "./card.js";
import { Field, FieldLabel } from "./ui/field.js";
import { Input } from "./ui/input.js";
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from "./ui/select.js";

/* ------------------------------------------------------------------ */
/* WizardShell: centered card + step rail used by onboarding and the  */
/* settings add-account flow. Any flow with >1-2 decisions is a       */
/* wizard — this is the one implementation.                           */
/* ------------------------------------------------------------------ */

export interface WizardShellProps {
	/** Ordered step labels for the rail. */
	steps: string[];
	/** Zero-based index of the active step. */
	activeStep: number;
	title: string;
	subtitle?: string;
	children: ReactNode;
	/** Footer slot: back/continue buttons, hints. */
	footer?: ReactNode;
	/** Hide the rail (welcome screen). */
	hideSteps?: boolean;
}

function StepRail({
	steps,
	activeStep,
}: Pick<WizardShellProps, "steps" | "activeStep">) {
	return (
		<ol className="flex items-center gap-1">
			{steps.map((label, i) => {
				const done = i < activeStep;
				const active = i === activeStep;
				return (
					<li key={label} className="flex items-center gap-1">
						{i > 0 && <span className="h-px w-5 bg-border" aria-hidden />}
						<span className="flex items-center gap-1.5">
							<span
								className={cn(
									"flex size-5 items-center justify-center rounded-full text-xs font-semibold tabular-nums",
									done && "bg-primary text-primary-foreground",
									active &&
										"tint [--c:var(--fabric-primary)] ring-1 ring-primary",
									!done && !active && "bg-muted text-faint",
								)}
							>
								{done ? <Check className="size-3" /> : i + 1}
							</span>
							<span
								className={cn(
									"hidden text-xs sm:inline",
									active ? "font-medium text-foreground" : "text-faint",
								)}
							>
								{label}
							</span>
						</span>
					</li>
				);
			})}
		</ol>
	);
}

export function WizardShell({
	steps,
	activeStep,
	title,
	subtitle,
	children,
	footer,
	hideSteps,
}: WizardShellProps) {
	return (
		// The shell is exactly the viewport, never more: the step's own content
		// is what scrolls, and the title and the footer actions are pinned
		// either side of it. A dry-run report or a list of accounts can run to
		// any length and the primary action stays where the reader can press it
		// (#1021).
		//
		// First-run is still a focal moment, so on larger screens the column
		// sits with its top edge about 30% down the viewport (optical centre).
		// That offset is a flex spacer rather than top padding because padding
		// cannot yield: the spacer collapses first and the card only gives up
		// height once the offset is gone.
		<div className="flex h-dvh w-full flex-col items-center overflow-hidden bg-background pb-[max(2rem,env(safe-area-inset-bottom,0px))] pl-[max(2rem,env(safe-area-inset-left,0px))] pr-[max(2rem,env(safe-area-inset-right,0px))] pt-[max(2rem,env(safe-area-inset-top,0px))] font-sans text-foreground">
			<div className="hidden shrink-[9999] basis-[30vh] sm:block" />
			{!hideSteps && (
				<div className="mb-5 w-full max-w-xl shrink-0">
					<StepRail steps={steps} activeStep={activeStep} />
				</div>
			)}
			<Card raised className="flex w-full min-h-0 max-w-xl flex-col">
				<div className="shrink-0 px-5 pt-5">
					<h1 className="text-xl font-semibold text-foreground">{title}</h1>
					{subtitle && (
						<p className="mt-1 text-dense text-muted-foreground">{subtitle}</p>
					)}
				</div>
				<div
					data-testid="wizard-body"
					className="min-h-0 overflow-y-auto px-5 py-5"
				>
					{children}
				</div>
				{footer && (
					<div
						data-testid="wizard-footer"
						className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-t border-border px-5 py-3"
					>
						{footer}
					</div>
				)}
			</Card>
		</div>
	);
}

/* ------------------------------------------------------------------ */
/* ConnectorTile: connector picker option (IMAP now, OAuth later).    */
/* ------------------------------------------------------------------ */

export interface ConnectorTileProps {
	name: string;
	description: string;
	icon: ReactNode;
	/** "coming soon" connectors render muted with a badge — still pressable. */
	comingSoon?: boolean;
	selected?: boolean;
	onSelect?: () => void;
}

// Per the never-disable tenet a "soon" tile stays pressable: with no handler it
// surfaces a one-line explainer instead of going dead.
const COMING_SOON_HINT = "Coming soon — use IMAP for now.";

export function ConnectorTile({
	name,
	description,
	icon,
	comingSoon,
	selected,
	onSelect,
}: ConnectorTileProps) {
	const [showHint, setShowHint] = useState(false);

	const handleClick = () => {
		if (onSelect) {
			onSelect();
			return;
		}
		if (comingSoon) setShowHint(true);
	};

	return (
		<div className="flex flex-col gap-1.5">
			<button
				type="button"
				onClick={handleClick}
				aria-disabled={comingSoon || undefined}
				className={cn(
					"flex flex-col items-start gap-2 rounded-md border p-3 text-left transition-colors",
					selected
						? "border-link tint [--c:var(--fabric-accent)]"
						: "border-border bg-card hover:border-input",
					comingSoon && "opacity-55",
				)}
			>
				<span className={cn("text-muted-foreground", selected && "text-link")}>
					{icon}
				</span>
				<span className="flex items-center gap-2">
					<span className="text-dense font-semibold text-foreground">
						{name}
					</span>
					{comingSoon && (
						<span className="rounded-full bg-muted px-1.5 py-0.5 text-xs text-faint">
							soon
						</span>
					)}
				</span>
				<span className="text-xs text-muted-foreground">{description}</span>
			</button>
			{showHint && <p className="text-xs text-faint">{COMING_SOON_HINT}</p>}
		</div>
	);
}

/* ------------------------------------------------------------------ */
/* Server settings field group: host / port / security for one        */
/* protocol (IMAP or SMTP). Responsive — stacks to one column on phone */
/* so the Security select is never clipped — and shared by the         */
/* onboarding flow and the settings add-account form.                  */
/* ------------------------------------------------------------------ */

export interface ServerFieldsProps {
	/** "IMAP — incoming" / "SMTP — outgoing". */
	legend: string;
	/** Optional badge after the legend ("detected" / "preset"). */
	badge?: { label: string; tone: BadgeProps["tone"] };
	host: string;
	port: string;
	security: ServerSecurity;
	/** Locked presets render read-only and omit change handlers. */
	readOnly?: boolean;
	onHostChange?: (value: string) => void;
	onPortChange?: (value: string) => void;
	onSecurityChange?: (value: ServerSecurity) => void;
	hostPlaceholder?: string;
	portPlaceholder?: string;
}

export function ServerFields({
	legend,
	badge,
	host,
	port,
	security,
	readOnly,
	onHostChange,
	onPortChange,
	onSecurityChange,
	hostPlaceholder,
	portPlaceholder,
}: ServerFieldsProps) {
	const hostId = useId();
	const portId = useId();
	const securityId = useId();
	return (
		<fieldset>
			<legend className="flex items-center gap-2 text-dense font-semibold text-foreground">
				{legend}
				{badge && <Badge tone={badge.tone}>{badge.label}</Badge>}
			</legend>
			<div className="mt-2 grid grid-cols-1 gap-3 sm:grid-cols-[1fr_6rem_8rem] sm:gap-2">
				<Field>
					<FieldLabel htmlFor={hostId}>Host</FieldLabel>
					{onHostChange ? (
						<Input
							id={hostId}
							readOnly={readOnly}
							value={host}
							onChange={(e) => onHostChange(e.target.value)}
							placeholder={hostPlaceholder}
						/>
					) : (
						<Input
							id={hostId}
							readOnly={readOnly}
							defaultValue={host}
							placeholder={hostPlaceholder}
						/>
					)}
				</Field>
				<Field>
					<FieldLabel htmlFor={portId}>Port</FieldLabel>
					{onPortChange ? (
						<Input
							id={portId}
							readOnly={readOnly}
							value={port}
							onChange={(e) => onPortChange(e.target.value)}
							placeholder={portPlaceholder}
						/>
					) : (
						<Input
							id={portId}
							readOnly={readOnly}
							defaultValue={port}
							placeholder={portPlaceholder}
						/>
					)}
				</Field>
				<Field>
					<FieldLabel htmlFor={securityId}>Security</FieldLabel>
					<Select
						items={serverSecurityOptions}
						disabled={readOnly}
						{...(onSecurityChange
							? { value: security }
							: { defaultValue: security })}
						onValueChange={(next) => next && onSecurityChange?.(next)}
					>
						<SelectTrigger id={securityId}>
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
		</fieldset>
	);
}

/* ------------------------------------------------------------------ */
/* CheckRow: live status line for connection tests & sync checks.     */
/* ------------------------------------------------------------------ */

export interface CheckRowProps {
	label: string;
	detail?: string;
	state: "pending" | "running" | "ok" | "failed";
}

export function CheckRow({ label, detail, state }: CheckRowProps) {
	return (
		<div className="flex items-start gap-3 py-2">
			<span
				className={cn(
					"mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full text-xs",
					state === "ok" && "bg-success text-primary-foreground",
					state === "failed" && "bg-destructive text-primary-foreground",
					state === "running" && "border border-primary text-primary",
					state === "pending" && "border border-border text-faint",
				)}
			>
				{state === "ok" && <Check className="size-3" />}
				{state === "failed" && "!"}
				{state === "running" && (
					<span className="size-2 animate-pulse rounded-full bg-primary" />
				)}
			</span>
			<div className="min-w-0">
				<div
					className={cn(
						"text-dense",
						state === "failed"
							? "font-medium text-destructive"
							: "text-foreground",
					)}
				>
					{label}
				</div>
				{detail && <div className="mt-0.5 text-xs text-faint">{detail}</div>}
			</div>
		</div>
	);
}
