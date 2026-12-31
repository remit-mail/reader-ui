import {
	ConfirmPrompt,
	DrawerRow,
	MoveDrawer,
	PhoneBar,
	type ThreadRowData,
} from "@remit/ui";
import {
	Archive,
	Ellipsis,
	FolderInput,
	MailOpen,
	OctagonAlert,
	RefreshCw,
	Sparkles,
	Tag,
	Trash,
} from "@remit/ui/icons";
import { useState } from "react";
import { MainBar } from "./MainBar";
import { FOLDERS, MAILS, WORK } from "./made-up";
import { ListTop, MailRow, PhoneScreen, SelectingTop } from "./PhoneScreen";

type Drawer = "more" | "move" | "label";

const LABELS = ["Bills", "Garden", "Read later", "Tickets"];

const emails = (count: number) =>
	`${count} ${count === 1 ? "email" : "emails"}`;

export interface SelectingProps {
	/** The emails that are ticked. Left out, nobody is selecting. */
	ticked?: string[];
	drawer?: Drawer;
	/** The list is Trash, where the first button erases after a question. */
	inTrash?: boolean;
	asksToErase?: boolean;
	/** Every other email is another account's, as in the unified inbox. */
	twoAccounts?: boolean;
}

/** A list on a phone while emails are ticked. What to do with them is in the bar. */
export function Selecting({
	ticked: startsWith,
	drawer: startsOn,
	inTrash = false,
	asksToErase = false,
	twoAccounts = false,
}: SelectingProps) {
	const [mails, setMails] = useState<ThreadRowData[]>(() =>
		MAILS.map((mail, index) =>
			twoAccounts && index % 2 === 1 ? { ...mail, accountId: WORK } : mail,
		),
	);
	const [ticked, setTicked] = useState(startsWith && new Set(startsWith));
	const [drawer, setDrawer] = useState<Drawer>(startsOn ?? "more");
	const [open, setOpen] = useState(startsOn !== undefined);
	const [asks, setAsks] = useState(asksToErase);

	const count = ticked?.size ?? 0;
	const show = (next: Drawer) => {
		setDrawer(next);
		setOpen(true);
	};
	const stop = () => {
		setOpen(false);
		setAsks(false);
		setTicked(undefined);
	};
	/** The emails leave the list, and that is all that says so. */
	const file = () => {
		setMails(mails.filter(({ id }) => !ticked?.has(id)));
		stop();
	};
	const tick = (id: string) => {
		const next = new Set(ticked);
		if (!next.delete(id)) next.add(id);
		setTicked(next);
	};
	const isIn = (accountId: string | undefined) =>
		mails.some((mail) => ticked?.has(mail.id) && mail.accountId === accountId);
	const spansAccounts = twoAccounts && isIn(MAILS[0].accountId) && isIn(WORK);

	const drawers = {
		more: {
			title: emails(count),
			children: (
				<>
					<DrawerRow icon={<MailOpen />} label="Mark read" onClick={stop} />
					<DrawerRow
						icon={<Tag />}
						label="Apply label"
						onClick={() => show("label")}
					/>
					<DrawerRow
						icon={<Sparkles />}
						label="Organize"
						detail="these and mail like them"
						onClick={stop}
					/>
					<DrawerRow
						icon={<OctagonAlert />}
						label="Report spam"
						onClick={file}
					/>
					<DrawerRow
						icon={<RefreshCw />}
						label="Check for spam again"
						onClick={stop}
					/>
				</>
			),
		},
		label: {
			title: `Label ${emails(count)}`,
			children: LABELS.map((label) => (
				<DrawerRow key={label} icon={<Tag />} label={label} onClick={stop} />
			)),
		},
		move: {
			title: `Move ${emails(count)}`,
			children: spansAccounts ? (
				<p className="px-3 py-3 text-sm text-muted-foreground">
					These emails are in two accounts, and each account has its own
					folders. Tick emails of one account to move them. Trash and Archive
					work for both.
				</p>
			) : (
				<MoveDrawer
					folders={FOLDERS.map((folder) => ({
						...folder,
						label: folder.id === "inbox" ? "Inbox" : folder.label,
						messageCount: undefined,
						isCurrent: folder.id === "inbox",
					}))}
					open={open}
					onMove={file}
				/>
			),
		},
	};

	return (
		<>
			<PhoneScreen
				bar={
					ticked ? (
						<PhoneBar
							label="Selected emails"
							tabs={[
								{
									id: "trash",
									label: inTrash ? "Delete" : "Trash",
									icon: Trash,
									disabled: count === 0,
									onClick: inTrash ? () => setAsks(true) : file,
								},
								{
									label: "Archive",
									icon: Archive,
									disabled: count === 0,
									onClick: file,
								},
								{
									label: "Move",
									icon: FolderInput,
									disabled: count === 0,
									onClick: () => show("move"),
								},
								{
									label: "More",
									icon: Ellipsis,
									disabled: count === 0,
									opens: true,
								},
							]}
							drawer={{
								...drawers[drawer],
								open,
								onOpenChange: (next) => {
									if (!next) setOpen(false);
									else if (count > 0) show("more");
								},
							}}
						/>
					) : (
						<MainBar />
					)
				}
			>
				{ticked ? (
					<SelectingTop
						count={count}
						all={count === mails.length}
						onToggleAll={() =>
							setTicked(
								new Set(
									count === mails.length ? [] : mails.map(({ id }) => id),
								),
							)
						}
						onCancel={stop}
					/>
				) : (
					<ListTop
						title={inTrash ? "Trash" : "Inbox"}
						onSelect={() => setTicked(new Set())}
					/>
				)}
				<div className="flex-1 overflow-y-auto px-2 pb-[var(--app-tab-bar,0px)]">
					{mails.map((mail) => (
						<MailRow
							key={mail.id}
							mail={mail}
							ticked={ticked?.has(mail.id) ?? false}
							isSelecting={ticked !== undefined}
							onTick={() => tick(mail.id)}
						/>
					))}
				</div>
			</PhoneScreen>
			<ConfirmPrompt
				isOpen={asks}
				title={`Permanently delete ${count} messages?`}
				description="They are erased from the mail server and cannot be restored."
				confirmLabel="Delete permanently"
				destructive
				onConfirm={file}
				onCancel={() => setAsks(false)}
			/>
		</>
	);
}
