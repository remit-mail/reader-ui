import {
	Button,
	DrawerRow,
	FolderTreePicker,
	NoticePlace,
	SidePanel,
} from "@remit/ui";
import { Folder, Plus } from "@remit/ui/icons";
import { useRef, useState } from "react";
import { MainBar } from "./MainBar";
import { FOLDERS, MAILS, PERSONAL } from "./made-up";
import { ListTop, MailRow, nothing, PhoneScreen } from "./PhoneScreen";

const messages = (count: number) =>
	`${count} ${count === 1 ? "message" : "messages"}`;

export interface ArchiveFolderProps {
	/** The question about Trash with its own words, or a drawer where one tap is the answer. */
	way: "like-trash" | "one-tap";
	/** The messages that wait for the answer. */
	count: number;
	chosen?: string;
}

/** Archiving in an account that has no Archive folder. */
export function ArchiveFolder({ way, count, chosen }: ArchiveFolderProps) {
	const [open, setOpen] = useState(true);
	const close = () => setOpen(false);
	const Question = way === "like-trash" ? LikeTrash : OneTap;
	return (
		<>
			<PhoneScreen bar={<MainBar />}>
				<ListTop title="Inbox" onSelect={nothing} />
				<div className="flex-1 overflow-y-auto px-2 pb-[var(--app-tab-bar,0px)]">
					{MAILS.map((mail) => (
						<MailRow
							key={mail.id}
							mail={mail}
							ticked={false}
							isSelecting={false}
							onTick={nothing}
						/>
					))}
				</div>
			</PhoneScreen>
			<Question open={open} count={count} chosen={chosen} onClose={close} />
		</>
	);
}

interface QuestionProps {
	open: boolean;
	count: number;
	chosen?: string;
	onClose: () => void;
}

/** The parts and the layout of `RoleAppointmentPrompt`, which asks for Trash. */
function LikeTrash({ open, count, chosen, onClose }: QuestionProps) {
	const [selectedId, setSelectedId] = useState(chosen);
	const question = useRef<HTMLParagraphElement>(null);
	return (
		<SidePanel
			open={open}
			onClose={onClose}
			title="No folder is set as Archive"
			description="Nothing has been archived. Remit files archived mail in the folder you set as Archive, and this account has none."
			initialFocus={question}
			fill
		>
			<div className="flex flex-col gap-3 px-6 pb-3">
				<p className="text-xs text-faint">{PERSONAL}</p>
				<p ref={question} tabIndex={-1} className="text-sm outline-none">
					Which folder does this account use for archived mail? You can change
					it later in Settings.
				</p>
			</div>
			<div className="flex min-h-0 flex-1 overflow-hidden px-3">
				<FolderTreePicker
					folders={FOLDERS}
					selectedId={selectedId}
					onSelect={setSelectedId}
					onCreateFolder={async (name) => ({
						id: name,
						label: name,
						path: name,
					})}
					onCancel={onClose}
					labels={{
						treeAriaLabel: "Folders on this account",
						optionLabel: ({ label }) => `Set ${label} as Archive`,
					}}
				/>
			</div>
			<NoticePlace />
			<div className="flex flex-wrap gap-2 px-6 py-4 [&_button]:min-h-11">
				<Button variant="secondary" onClick={onClose}>
					Cancel
				</Button>
				{selectedId && (
					<Button onClick={onClose}>
						<span className="truncate">
							Set as Archive and archive {messages(count)}
						</span>
					</Button>
				)}
			</div>
		</SidePanel>
	);
}

function OneTap({ open, count, onClose }: QuestionProps) {
	return (
		<SidePanel
			open={open}
			onClose={onClose}
			title="Which folder is your Archive?"
			description={`${PERSONAL} has none yet. Your tap archives ${messages(count)} and sets the folder. You can change it later in Settings.`}
			phone="sheet"
		>
			<div className="-mx-2">
				<DrawerRow
					icon={<Plus />}
					label="New folder “Archive”"
					onClick={onClose}
				/>
				{FOLDERS.map(({ id, label, messageCount }) => (
					<DrawerRow
						key={id}
						icon={<Folder />}
						label={label}
						detail={messageCount?.toLocaleString("en")}
						onClick={onClose}
					/>
				))}
			</div>
		</SidePanel>
	);
}
