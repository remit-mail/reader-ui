import { type ReactNode, useState } from "react";
import { ChevronLeft, Info, Menu } from "../icons.js";
import { cn } from "../lib/cn.js";
import { NoticePlace } from "./notice-place.js";
import { Badge } from "./reui/badge.js";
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
	onSelect: (id: string) => void;
	onBackToMail: () => void;
	/** Rows below the categories in the sheet, where there is no top bar for them. */
	menuFooter?: ReactNode;
}

const MENU_ROW_CLASS =
	"flex h-11 w-full items-center gap-3 rounded-md px-3 text-left text-sm text-muted-foreground outline-none hover:bg-card/70 hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50 aria-[current=page]:bg-card aria-[current=page]:text-foreground aria-[current=page]:shadow-xs desktop:h-9";

/** Something to do from the settings menu, as a row like the categories. */
export function SettingsMenuAction({
	icon,
	label,
	onClick,
}: {
	icon: ReactNode;
	label: string;
	onClick: () => void;
}) {
	return (
		<button type="button" onClick={onClick} className={MENU_ROW_CLASS}>
			{icon}
			{label}
		</button>
	);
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
	onSelect,
	onBackToMail,
	menuFooter,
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
						className={MENU_ROW_CLASS}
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
			<aside className="hidden w-62 shrink-0 flex-col gap-4 overflow-y-auto px-3 py-4 desktop:flex">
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
						className="size-11 desktop:hidden"
						onClick={onBackToMail}
						aria-label="Back to mail"
					>
						<ChevronLeft />
					</Button>
					<Button
						variant="ghost"
						size="icon"
						className="size-11 desktop:hidden"
						onClick={() => setMenuOpen(true)}
						aria-label="Open settings menu"
						aria-haspopup="dialog"
					>
						<Menu />
					</Button>
					<div className="min-w-0 pl-1 desktop:pl-0">
						<div className="flex items-center gap-1">
							<h1 className="truncate font-title desktop:text-xl">{title}</h1>
							{help && (
								<Button
									variant="ghost"
									size="icon-sm"
									className="size-11 desktop:size-7"
									onClick={() => setHelpOpen(true)}
									aria-label={`About ${title}`}
									aria-haspopup="dialog"
								>
									<Info />
								</Button>
							)}
						</div>
						{description && (
							<p className="hidden text-sm text-muted-foreground desktop:block">
								{description}
							</p>
						)}
					</div>
				</header>

				<div className="min-h-0 flex-1 overflow-y-auto">
					<div className="flex max-w-2xl flex-col gap-6 px-4 py-4 pb-10 desktop:box-content desktop:px-8">
						{children}
					</div>
				</div>
				<NoticePlace />
			</main>

			<SidePanel
				open={menuOpen}
				phone="sheet"
				title="Settings"
				onClose={() => setMenuOpen(false)}
			>
				{categories}
				{menuFooter && (
					<div className="mt-3 grid gap-1 border-t border-border pt-3">
						{menuFooter}
					</div>
				)}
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
	/** Danger ring (blocked senders). */
	danger?: boolean;
	trailing?: ReactNode;
}

export function SenderFlagRow({
	name,
	email,
	meta,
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
				<div className="text-xs text-faint">{meta}</div>
			</div>
			{trailing && <div className="shrink-0">{trailing}</div>}
		</div>
	);
}

/* ------------------------------------------------------------------ */
/* AccountHealthCard: an account, when it was checked, what is wrong   */
/* with it, and what it is used for. One that works has no mark.       */
/* ------------------------------------------------------------------ */

export interface AccountHealthCardProps {
	label: string;
	email: string;
	connector: string;
	/** When it was last looked at, e.g. "checked 2 minutes ago". */
	checkedLabel: string;
	muted?: boolean;
	/** What is wrong, when something is. */
	errorDetail?: string;
	trailing?: ReactNode;
	/** What belongs to this account alone, such as its switches. */
	children?: ReactNode;
}

export function AccountHealthCard({
	label,
	email,
	connector,
	checkedLabel,
	muted = false,
	errorDetail,
	trailing,
	children,
}: AccountHealthCardProps) {
	return (
		<section
			aria-label={email}
			className="rounded-md border border-border bg-card"
		>
			{/* A phone has no room for a long address beside two buttons, so they
			    go under it. A lone button stays beside it. */}
			<div
				className={cn(
					"flex flex-wrap items-center gap-3 px-3 py-3",
					muted && "opacity-65",
				)}
			>
				<div className="flex min-w-0 flex-1 basis-60 items-center gap-3">
					<SenderAvatar name={label} />
					<div className="min-w-0 flex-1 text-xs text-muted-foreground">
						<div className="flex items-center gap-2">
							<span className="truncate text-dense font-semibold text-foreground">
								{label}
							</span>
							{muted && <Badge variant="secondary">muted</Badge>}
						</div>
						<p className="wrap-anywhere">{email}</p>
						<p>
							{connector} · {checkedLabel}
						</p>
					</div>
				</div>
				{trailing && <div className="shrink-0">{trailing}</div>}
			</div>
			{errorDetail && (
				<div className="border-t border-border px-3 py-2">
					<code className="block rounded-md tint [--c:var(--fabric-bad)] px-2 py-1 text-xs wrap-anywhere">
						{errorDetail}
					</code>
				</div>
			)}
			{children && (
				<div className="border-t border-border px-3 py-3">{children}</div>
			)}
		</section>
	);
}
