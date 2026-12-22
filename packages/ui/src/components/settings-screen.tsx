import { type ReactNode, useState } from "react";
import { ChevronLeft, Info, Menu } from "../icons.js";
import { cn } from "../lib/cn.js";
import { Badge, type BadgeProps } from "./reui/badge.js";
import { SenderAvatar } from "./sender-avatar.js";
import { SidePanel } from "./side-panel.js";
import { Button } from "./ui/button.js";

export interface SettingsNavItem {
	id: string;
	label: string;
	icon?: ReactNode;
	/** A host-supplied destination outside the settings router. */
	href?: string;
}

export interface SettingsLayoutProps {
	items: SettingsNavItem[];
	activeId: string;
	title: string;
	description?: string;
	children: ReactNode;
	/** What the page's (i) button opens beside it. */
	help?: ReactNode;
	/** The page scrolls itself, such as a long list under its own filter. */
	flush?: boolean;
	onSelect: (id: string) => void;
	onBackToMail: () => void;
}

/**
 * Fabric's settings layout: the categories on the left and the open one on the
 * right, from the left edge. Where one pane fills the screen the categories
 * open in a sheet.
 */
export function SettingsLayout({
	items,
	activeId,
	title,
	description,
	children,
	help,
	flush,
	onSelect,
	onBackToMail,
}: SettingsLayoutProps) {
	const [menuOpen, setMenuOpen] = useState(false);
	const [helpOpen, setHelpOpen] = useState(false);

	const categories = (
		<nav aria-label="Settings" className="grid gap-1">
			{items.map((item) => {
				const Item = item.href ? "a" : "button";
				return (
					<Item
						key={item.id}
						href={item.href}
						type={item.href ? undefined : "button"}
						aria-current={item.id === activeId ? "page" : undefined}
						onClick={() => {
							if (!item.href) onSelect(item.id);
							setMenuOpen(false);
						}}
						className="flex h-11 w-full items-center gap-3 rounded-md px-3 text-left text-sm text-muted-foreground outline-none hover:bg-card/70 hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50 aria-[current=page]:bg-card aria-[current=page]:text-foreground aria-[current=page]:shadow-xs desktop:h-9"
					>
						{item.icon}
						{item.label}
					</Item>
				);
			})}
		</nav>
	);

	return (
		<div className="wash safe-area-frame flex h-dvh w-full overflow-hidden font-sans text-foreground">
			<aside className="hidden w-64 shrink-0 flex-col gap-4 overflow-y-auto px-3 py-4 desktop:flex">
				<Button
					variant="ghost"
					className="justify-start"
					onClick={onBackToMail}
				>
					<ChevronLeft />
					Back to mail
				</Button>
				{categories}
			</aside>

			<main className="flex min-w-0 flex-1 flex-col">
				<header className="flex h-14 shrink-0 items-center gap-1 px-2 desktop:h-auto desktop:items-start desktop:px-8 desktop:pt-6 desktop:pb-2">
					<Button
						variant="ghost"
						size="icon"
						className="desktop:hidden"
						onClick={onBackToMail}
						aria-label="Back to mail"
					>
						<ChevronLeft />
					</Button>
					<Button
						variant="ghost"
						size="icon"
						className="desktop:hidden"
						onClick={() => setMenuOpen(true)}
						aria-label="Open settings menu"
						aria-haspopup="dialog"
					>
						<Menu />
					</Button>
					<div className="min-w-0 pl-1 desktop:pl-0">
						<h1 className="truncate font-title desktop:text-xl">{title}</h1>
						{description && (
							<p className="hidden text-sm text-muted-foreground desktop:block">
								{description}
							</p>
						)}
					</div>
					{help && (
						<Button
							variant="ghost"
							size="icon-sm"
							onClick={() => setHelpOpen(true)}
							aria-label={`About ${title}`}
							aria-haspopup="dialog"
						>
							<Info />
						</Button>
					)}
				</header>

				{flush ? (
					<div className="flex min-h-0 flex-1 flex-col">{children}</div>
				) : (
					<div className="min-h-0 flex-1 overflow-y-auto">
						<div className="flex max-w-2xl flex-col gap-6 px-4 py-4 pb-10 desktop:box-content desktop:px-8">
							{children}
						</div>
					</div>
				)}
			</main>

			<SidePanel
				open={menuOpen}
				phone="sheet"
				title="Settings"
				onClose={() => setMenuOpen(false)}
			>
				{categories}
			</SidePanel>
			<SidePanel
				open={helpOpen}
				title={`About ${title}`}
				onClose={() => setHelpOpen(false)}
			>
				<div className="text-sm text-muted-foreground">{help}</div>
			</SidePanel>
		</div>
	);
}

/* ------------------------------------------------------------------ */
/* SenderFlagRow: one row in the Senders & Rules lists. The human-    */
/* readable face of AddressFlags. Dense, full-bleed hover, content    */
/* on the shared row inset.                                           */
/* ------------------------------------------------------------------ */

export interface SenderFlagRowProps {
	name: string;
	email: string;
	/** Engagement line, e.g. "34 received · you replied 12×". */
	meta: string;
	/** Flag provenance, e.g. "muted Mar 2026 — too chatty". */
	caption?: string;
	/** Danger ring (blocked senders). */
	danger?: boolean;
	trailing?: ReactNode;
}

export function SenderFlagRow({
	name,
	email,
	meta,
	caption,
	danger,
	trailing,
}: SenderFlagRowProps) {
	return (
		<div className="flex items-center gap-3 px-3 py-2 hover:bg-muted">
			<span className={cn(danger && "rounded-full ring-2 ring-destructive/40")}>
				<SenderAvatar name={name} />
			</span>
			<div className="min-w-0 flex-1">
				<div className="flex flex-col gap-0 sm:flex-row sm:items-baseline sm:gap-2">
					<span className="truncate text-dense font-medium text-foreground">
						{name}
					</span>
					<span className="truncate text-xs text-faint">{email}</span>
				</div>
				<div className="text-xs text-faint">
					{meta}
					{caption && (
						<span className="text-muted-foreground"> · {caption}</span>
					)}
				</div>
			</div>
			{trailing && <div className="shrink-0">{trailing}</div>}
		</div>
	);
}

/* ------------------------------------------------------------------ */
/* AccountHealthCard: account row with sync status + health chips.    */
/* ------------------------------------------------------------------ */

export interface AccountHealthCardProps {
	label: string;
	email: string;
	connector: string;
	syncLabel: string;
	state: "healthy" | "error" | "muted";
	/** lastError summary when state = error. */
	errorDetail?: string;
	trailing?: ReactNode;
}

const stateBadge: Record<
	AccountHealthCardProps["state"],
	{ variant: BadgeProps["variant"]; label: string }
> = {
	healthy: { variant: "success-light", label: "healthy" },
	error: { variant: "destructive-light", label: "error" },
	muted: { variant: "secondary", label: "muted" },
};

export function AccountHealthCard({
	label,
	email,
	connector,
	syncLabel,
	state,
	errorDetail,
	trailing,
}: AccountHealthCardProps) {
	const badge = stateBadge[state];
	return (
		<div
			className={cn(
				"rounded-md border border-border bg-card",
				state === "muted" && "opacity-65",
			)}
		>
			<div className="flex flex-col gap-3 px-3 py-3 sm:flex-row sm:items-center">
				<div className="flex min-w-0 flex-1 items-center gap-3">
					<SenderAvatar name={label} />
					<div className="min-w-0 flex-1">
						<div className="flex items-center gap-2">
							<span className="truncate text-dense font-semibold text-foreground">
								{label}
							</span>
							<Badge variant={badge.variant}>{badge.label}</Badge>
						</div>
						<div className="truncate text-xs text-faint">
							{email} · {connector} · {syncLabel}
						</div>
					</div>
				</div>
				{trailing && <div className="shrink-0">{trailing}</div>}
			</div>
			{errorDetail && (
				<div className="border-t border-border px-3 py-2">
					<code className="block rounded-md tint [--c:var(--fabric-bad)] px-2 py-1 text-xs">
						{errorDetail}
					</code>
				</div>
			)}
		</div>
	);
}
