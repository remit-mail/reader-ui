import { type ReactNode, useId } from "react";
import { Check } from "../icons.js";
import { cn } from "../lib/cn.js";
import type { ServerSecurity } from "../lib/server-security.js";
import { Badge, type BadgeProps } from "./reui/badge.js";
import { ServerSecuritySelect } from "./server-security-select.js";
import { Field, FieldLabel } from "./ui/field.js";
import { Input } from "./ui/input.js";

/* ------------------------------------------------------------------ */
/* ConnectorTile: connector picker option .                            */
/* ------------------------------------------------------------------ */

export interface ConnectorTileProps {
	name: string;
	description: string;
	icon: ReactNode;
	selected?: boolean;
	onSelect?: () => void;
}

export function ConnectorTile({
	name,
	description,
	icon,
	selected,
	onSelect,
}: ConnectorTileProps) {
	return (
		<button
			type="button"
			onClick={onSelect}
			aria-pressed={selected}
			className={cn(
				"flex flex-col items-start gap-2 self-start rounded-md border p-3 text-left transition-colors",
				selected
					? "border-link tint [--c:var(--fabric-accent)]"
					: "border-border bg-card hover:border-input",
			)}
		>
			<span className={cn("text-muted-foreground", selected && "text-link")}>
				{icon}
			</span>
			<span className="text-dense font-semibold text-foreground">{name}</span>
			<span className="text-xs text-muted-foreground">{description}</span>
		</button>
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
	badge?: { label: string; variant: BadgeProps["variant"] };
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
				{badge && <Badge variant={badge.variant}>{badge.label}</Badge>}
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
					<ServerSecuritySelect
						id={securityId}
						disabled={readOnly}
						{...(onSecurityChange
							? { value: security, onChange: onSecurityChange }
							: { defaultValue: security })}
					/>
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
