import { useLayoutEffect, useRef, useState } from "react";
import { Folder, Plus, Search } from "../icons.js";
import { cn } from "../lib/cn.js";
import {
	type FolderTreeNode,
	filterFolderTree,
	orderFolderNodes,
} from "../lib/folder-tree.js";
import { isSelectable } from "../lib/folder-tree-focus.js";
import type { NavMailboxRole } from "./app-shell-types.js";
import { DrawerRow } from "./drawer-row.js";
import { FailureAlert } from "./failure-alert.js";
import { roleIcon } from "./nav-sidebar.js";
import {
	InputGroup,
	InputGroupAddon,
	InputGroupInput,
} from "./ui/input-group.js";

export interface MoveDestination extends FolderTreeNode {
	role?: NavMailboxRole;
}

export interface MoveDrawerProps {
	/** The account's folders an email can go to, in the order they show. */
	folders: readonly MoveDestination[];
	/** The provider's hierarchy separator. */
	delimiter?: string;
	/** The drawer is up. Closing it calls off the move into a folder still being made. */
	open: boolean;
	/** One tap moves, because Undo brings it back. */
	onMove: (folderId: string) => void;
	/** Makes a folder at the top level. The email then moves into it. */
	onCreateFolder?: (
		name: string,
		signal: AbortSignal,
	) => Promise<FolderTreeNode>;
}

// The user's own folders come before Archive, Spam and Trash, which have a button
// of their own. The Inbox comes first when the email isn't in it.
const rank = ({ role, isCurrent }: MoveDestination) =>
	role === undefined ? 1 : role === "inbox" && !isCurrent ? 0 : 2;

/**
 * Where to move the email, as the phone's drawer shows it: every folder of the
 * account, nested as on the server. The field at the top narrows them down, and
 * offers a new folder for a name that isn't there yet.
 */
export function MoveDrawer({
	folders,
	delimiter = "/",
	open,
	onMove,
	onCreateFolder,
}: MoveDrawerProps) {
	const [name, setName] = useState("");
	const [creating, setCreating] = useState(false);
	const [failure, setFailure] = useState<unknown>();
	const request = useRef<AbortController>(undefined);
	useLayoutEffect(() => {
		if (open) return () => request.current?.abort();
	}, [open]);
	const wanted = name.trim();
	const rows = filterFolderTree(
		orderFolderNodes(
			[...folders].sort((a, b) => rank(a) - rank(b)),
			delimiter,
		),
		wanted.toLowerCase(),
		delimiter,
	);
	const roles = new Map(folders.map(({ id, role }) => [id, role]));
	// Two folders that read the same, such as an old Trash beside the real one, say
	// where they are and how much they hold.
	const detail = ({ id, label, path, messageCount }: FolderTreeNode) => {
		const isAlone = !folders.some(
			(other) =>
				other.id !== id && other.label.toLowerCase() === label.toLowerCase(),
		);
		if (isAlone) return undefined;
		if (messageCount === undefined) return path;
		const emails = messageCount === 1 ? "email" : "emails";
		return `${path}, ${messageCount.toLocaleString()} ${emails}`;
	};
	const isNew =
		wanted !== "" &&
		!folders.some(({ path }) => path.toLowerCase() === wanted.toLowerCase());
	const create = () => {
		if (!onCreateFolder || creating) return;
		setCreating(true);
		setFailure(undefined);
		const controller = new AbortController();
		const { signal } = controller;
		request.current = controller;
		onCreateFolder(wanted, signal)
			.then((folder) => {
				if (!signal.aborted) onMove(folder.id);
			})
			.catch((error: unknown) => {
				if (!signal.aborted) setFailure(error);
			})
			.finally(() => setCreating(false));
	};
	return (
		// As tall as the drawer gets, so the field stays put while the list narrows.
		<div className="min-h-[calc(65dvh-7rem)]">
			<InputGroup className="my-1 h-11">
				<InputGroupAddon>
					<Search aria-hidden="true" />
				</InputGroupAddon>
				<InputGroupInput
					type="search"
					value={name}
					disabled={creating}
					onChange={(event) => {
						setName(event.target.value);
						setFailure(undefined);
					}}
					placeholder={
						onCreateFolder ? "Find or make a folder" : "Find a folder"
					}
					aria-label={
						onCreateFolder ? "Find or make a folder" : "Find a folder"
					}
				/>
			</InputGroup>
			{/* The email goes to one folder, so the others wait for the new one. */}
			<ul
				aria-label="Folders"
				inert={creating}
				className={cn(creating && "opacity-50")}
			>
				{rows.map((row) => {
					const { folder, depth } = row;
					const role = roles.get(folder.id);
					return (
						<li key={folder.id}>
							<DrawerRow
								icon={role ? roleIcon(role) : <Folder />}
								label={folder.label}
								depth={depth}
								detail={detail(folder)}
								unavailable={
									folder.isCurrent ? "It is here now" : !isSelectable(row)
								}
								onClick={() => onMove(folder.id)}
							/>
						</li>
					);
				})}
			</ul>
			{isNew && onCreateFolder && (
				<DrawerRow
					icon={<Plus />}
					label={creating ? `Making “${wanted}”…` : `New folder “${wanted}”`}
					onClick={create}
				/>
			)}
			{isNew && !onCreateFolder && rows.length === 0 && (
				<p className="px-3 py-3 text-sm text-muted-foreground" role="status">
					No folder is called “{wanted}”.
				</p>
			)}
			{failure !== undefined && (
				<FailureAlert
					title="Couldn't make that folder"
					error={failure}
					onRetry={create}
					className="my-2"
				/>
			)}
		</div>
	);
}
