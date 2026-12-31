import { Button, ConfirmPrompt, TabBar, type ThreadRowData } from "@remit/ui";
import { Trash } from "@remit/ui/icons";
import { useState } from "react";
import { MainBar } from "./MainBar";
import { REMIT_DRAFTS, SERVER_DRAFTS } from "./made-up";
import { ListTop, MailRow, PhoneScreen, SelectingTop } from "./PhoneScreen";

const ALL = [...REMIT_DRAFTS, ...SERVER_DRAFTS];

/** One sentence for both kinds: only a draft on the mail server can go to Trash. */
const whatHappens = (ids: ReadonlySet<string>): string => {
	const here = REMIT_DRAFTS.filter(({ id }) => ids.has(id)).length;
	const there = SERVER_DRAFTS.filter(({ id }) => ids.has(id)).length;
	const erased = `${here === 1 ? "The one" : `The ${here}`} written in Remit ${here === 1 ? "is" : "are"} gone for good.`;
	const moved = `${there === 1 ? "The one" : `The ${there}`} on the server ${there === 1 ? "goes" : "go"} to Trash.`;
	return [here > 0 && erased, there > 0 && moved].filter(Boolean).join(" ");
};

export interface DraftsProps {
	/** Select in the top line as in the other lists, or a bin on every row. */
	way: "select" | "bins";
	ticked?: string[];
	asks?: boolean;
}

export function Drafts({ way, ticked: startsWith, asks = false }: DraftsProps) {
	const [gone, setGone] = useState<ReadonlySet<string>>(new Set());
	const [ticked, setTicked] = useState(startsWith && new Set(startsWith));
	const [asksFor, setAsksFor] = useState(
		new Set<string>(asks ? startsWith : []),
	);
	const count = ticked?.size ?? 0;
	const left = ALL.filter(({ id }) => !gone.has(id));
	const tick = (id: string) => {
		const next = new Set(ticked);
		if (!next.delete(id)) next.add(id);
		setTicked(next);
	};
	const section = (label: string, drafts: ThreadRowData[]) => {
		const shown = drafts.filter(({ id }) => !gone.has(id));
		return (
			shown.length > 0 && (
				<section aria-label={label}>
					<div className="flex items-baseline justify-between px-4 py-1 text-xs text-faint">
						<span className="font-semibold tracking-wider uppercase">
							{label}
						</span>
						<span className="tabular-nums">{shown.length}</span>
					</div>
					<div className="divide-y divide-border">
						{shown.map((draft) => (
							<MailRow
								key={draft.id}
								mail={draft}
								ticked={ticked?.has(draft.id) ?? false}
								isSelecting={ticked !== undefined}
								onTick={() => tick(draft.id)}
								after={
									way === "bins" && (
										<Button
											variant="ghost"
											size="icon"
											aria-label={`Delete draft ${draft.subject}`}
											className="size-11 shrink-0 text-muted-foreground"
											onClick={() => setAsksFor(new Set([draft.id]))}
										>
											<Trash />
										</Button>
									)
								}
							/>
						))}
					</div>
				</section>
			)
		);
	};
	const asked = asksFor.size;
	return (
		<>
			<PhoneScreen
				bar={
					ticked ? (
						<TabBar
							label="Selected drafts"
							tabs={[
								{
									label: "Delete",
									icon: Trash,
									disabled: count === 0,
									onClick: () => setAsksFor(ticked),
								},
							]}
							className=""
						/>
					) : (
						<MainBar />
					)
				}
			>
				{ticked ? (
					<SelectingTop
						count={count}
						all={count === left.length}
						onToggleAll={() =>
							setTicked(
								new Set(count === left.length ? [] : left.map(({ id }) => id)),
							)
						}
						onCancel={() => setTicked(undefined)}
					/>
				) : way === "select" ? (
					<ListTop title="Drafts" onSelect={() => setTicked(new Set())} />
				) : (
					<div className="flex h-10 shrink-0 items-center px-4">
						<h1 className="text-sm font-label">Drafts</h1>
					</div>
				)}
				<div className="flex-1 overflow-y-auto pb-[var(--app-tab-bar,0px)]">
					{section("Not yet sent (Remit)", REMIT_DRAFTS)}
					{section("On the server", SERVER_DRAFTS)}
				</div>
			</PhoneScreen>
			<ConfirmPrompt
				isOpen={asked > 0}
				title={asked === 1 ? "Delete this draft?" : `Delete ${asked} drafts?`}
				description={whatHappens(asksFor)}
				confirmLabel="Delete"
				destructive
				onConfirm={() => {
					setGone(new Set([...gone, ...asksFor]));
					setAsksFor(new Set());
					setTicked(undefined);
				}}
				onCancel={() => setAsksFor(new Set())}
			/>
		</>
	);
}
