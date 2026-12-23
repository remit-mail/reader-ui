import {
	Badge,
	type BadgeProps,
	Button,
	ConfirmPrompt,
	cn,
	DESKTOP_MEDIA_QUERY,
	MessageBodyView,
	useMatchMedia,
} from "@remit/ui";
import {
	ArrowLeft,
	CircleAlert,
	CircleCheckBig,
	Pencil,
	RotateCcw,
	Trash,
	TriangleAlert,
} from "@remit/ui/icons";
import { useState } from "react";
import { type Mail, recipientsOf, type WordId, wordIdOf } from "./mails";
import { Shell } from "./Shell";

interface Word {
	label: string;
	icon: typeof CircleAlert;
	badge: BadgeProps["variant"];
	row?: string;
	/** It counts in the number beside Outbox. */
	toCheck?: boolean;
	/** The row says why. Every opened mail does. */
	rowReason?: boolean;
	sendAgain?: boolean;
	edit?: boolean;
	remove?: boolean;
}

/** The words a mail gets after Send, and what a person can do with each. */
const WORDS: Record<WordId, Word> = {
	sent: { label: "Sent", icon: CircleCheckBig, badge: "success-light" },
	notSent: {
		label: "Not sent",
		icon: CircleAlert,
		badge: "destructive-light",
		row: "tint [--c:var(--fabric-bad)]",
		toCheck: true,
		rowReason: true,
		sendAgain: true,
		edit: true,
		remove: true,
	},
	mayHaveBeenSent: {
		label: "May have been sent",
		icon: TriangleAlert,
		badge: "warning-light",
		row: "bg-warning/10",
		toCheck: true,
		edit: true,
		remove: true,
	},
	sentNotFiled: {
		label: "Sent, not filed",
		icon: CircleCheckBig,
		badge: "success-light",
		remove: true,
	},
};

const wordOf = (mail: Mail): Word => WORDS[wordIdOf(mail)];

const PHONE_BUTTON = "h-11 desktop:h-8";

/** The number beside Outbox. */
export const toCheckOf = (mails: Mail[]): number =>
	mails.filter((mail) => wordOf(mail).toCheck).length;

function WordBadge({ mail }: { mail: Mail }) {
	const { icon: Icon, badge, label } = wordOf(mail);
	return (
		<Badge variant={badge}>
			<Icon aria-hidden="true" />
			{label}
		</Badge>
	);
}

/** A row has no buttons. A press opens the mail. */
function Row({
	mail,
	selected,
	onOpen,
}: {
	mail: Mail;
	selected: boolean;
	onOpen: () => void;
}) {
	const { row, rowReason } = wordOf(mail);
	return (
		<button
			type="button"
			className={cn(
				"block w-full border-b border-border px-4 py-3 text-left hover:bg-muted",
				selected ? "tint [--c:var(--fabric-accent)]" : row,
			)}
			onClick={onOpen}
		>
			<span className="flex items-center justify-between gap-2">
				<span className="truncate text-dense font-medium">
					{recipientsOf(mail)}
				</span>
				<span className="shrink-0 text-xs text-muted-foreground">
					{new Date(mail.updatedAt).toLocaleTimeString(undefined, {
						hour: "numeric",
						minute: "2-digit",
					})}
				</span>
			</span>
			<span className="block truncate text-dense">
				{mail.subject || "No subject"}
			</span>
			<span className="mt-1 flex items-center gap-2">
				<WordBadge mail={mail} />
				{rowReason && (
					<span className="truncate text-xs text-muted-foreground">
						{mail.lastError}
					</span>
				)}
			</span>
		</button>
	);
}

/** With two or more mails that weren't sent, one button sends them all again. */
function ListHeader({
	mails,
	onSendAgain,
}: {
	mails: Mail[];
	onSendAgain: (again: Mail[]) => void;
}) {
	const notSent = mails.filter((mail) => wordOf(mail).sendAgain);
	const count = "text-xs text-faint";
	return (
		<div className="flex min-h-10 shrink-0 items-center gap-3 px-4">
			<h1 className="flex-1 text-sm font-label">Outbox</h1>
			{notSent.length > 1 ? (
				<>
					<span className={count}>{notSent.length} not sent</span>
					<Button
						className={cn(PHONE_BUTTON, "my-1")}
						onClick={() => onSendAgain(notSent)}
					>
						<RotateCcw />
						Send again
					</Button>
				</>
			) : (
				<span className={count}>
					{mails.length} {mails.length === 1 ? "message" : "messages"}
				</span>
			)}
		</div>
	);
}

function Addresses({
	label,
	addresses = [],
}: {
	label: string;
	addresses?: string[];
}) {
	if (addresses.length === 0) return null;
	return (
		<>
			<dt>{label}</dt>
			<dd>{addresses.join(", ")}</dd>
		</>
	);
}

function OpenedMail({
	mail,
	onBack,
	onSendAgain,
	onDelete,
}: {
	mail: Mail;
	onBack?: () => void;
	onSendAgain: () => void;
	onDelete: () => void;
}) {
	const { sendAgain, edit, remove } = wordOf(mail);
	return (
		<div className="h-full overflow-y-auto pb-[var(--app-tab-bar,0px)]">
			<div className="border-b border-border p-4">
				{onBack && (
					<Button
						variant="ghost"
						className="-mt-2 -ml-2.5 h-11 text-muted-foreground"
						onClick={onBack}
					>
						<ArrowLeft />
						Back
					</Button>
				)}
				<h1 className="mb-3 text-xl font-semibold">
					{mail.subject || "No subject"}
				</h1>
				<dl className="grid grid-cols-[3rem_1fr] gap-x-2 gap-y-1 text-dense [&_dt]:text-muted-foreground">
					<dt>From:</dt>
					<dd>
						{mail.fromName} &lt;{mail.fromAddress}&gt;
					</dd>
					<Addresses label="To:" addresses={mail.toAddresses} />
					<Addresses label="Cc:" addresses={mail.ccAddresses} />
					<Addresses label="Bcc:" addresses={mail.bccAddresses} />
					<dt>Date:</dt>
					<dd>
						{new Date(mail.updatedAt).toLocaleString(undefined, {
							dateStyle: "medium",
							timeStyle: "short",
						})}
					</dd>
				</dl>
				<div className="mt-4 grid justify-items-start gap-2">
					<WordBadge mail={mail} />
					{mail.lastError && (
						<p className="max-w-prose text-dense">{mail.lastError}</p>
					)}
				</div>
				{remove && (
					<div className="mt-3 flex flex-wrap gap-2">
						{sendAgain && (
							<Button className={PHONE_BUTTON} onClick={onSendAgain}>
								<RotateCcw />
								Send again
							</Button>
						)}
						{edit && (
							<Button variant="secondary" className={PHONE_BUTTON}>
								<Pencil />
								Edit as draft
							</Button>
						)}
						<Button
							variant="destructive"
							className={PHONE_BUTTON}
							onClick={onDelete}
						>
							<Trash />
							Delete
						</Button>
					</div>
				)}
			</div>
			<div className="p-4">
				<MessageBodyView text={mail.textBody} />
			</div>
		</div>
	);
}

export interface OutboxDrawingProps {
	mails: Mail[];
	/** The opened mail. */
	openId?: string;
	/** The phone's folders are up, with the number beside Outbox. */
	foldersOpen?: boolean;
}

/** The Outbox after Send. Edit as draft does nothing here. */
export function OutboxDrawing({
	mails: initialMails,
	openId: initialOpenId,
	foldersOpen,
}: OutboxDrawingProps) {
	const isDesktop = useMatchMedia(DESKTOP_MEDIA_QUERY);
	const [mails, setMails] = useState(initialMails);
	const [openId, setOpenId] = useState(initialOpenId);
	const [deleting, setDeleting] = useState<Mail>();
	const opened = mails.find(
		({ outboxMessageId }) => outboxMessageId === openId,
	);
	const close = () => setOpenId(undefined);
	const sendAgain = (again: Mail[]) =>
		setMails((current) =>
			current.map((mail) =>
				again.includes(mail)
					? { ...mail, status: "queued", lastError: undefined }
					: mail,
			),
		);

	return (
		<>
			<Shell
				place="outbox"
				toCheck={toCheckOf(mails)}
				onOpenOutbox={close}
				foldersOpen={foldersOpen}
				list={
					<div className="flex h-full flex-col">
						<ListHeader mails={mails} onSendAgain={sendAgain} />
						<div className="flex-1 overflow-y-auto pb-[var(--app-tab-bar,0px)]">
							{mails.map((mail) => (
								<Row
									key={mail.outboxMessageId}
									mail={mail}
									selected={mail === opened}
									onOpen={() => setOpenId(mail.outboxMessageId)}
								/>
							))}
						</div>
					</div>
				}
				item={
					opened && (
						<OpenedMail
							mail={opened}
							onBack={isDesktop ? undefined : close}
							onSendAgain={() => sendAgain([opened])}
							onDelete={() => setDeleting(opened)}
						/>
					)
				}
			/>
			<ConfirmPrompt
				isOpen={deleting !== undefined}
				title="Delete the only copy?"
				confirmLabel="Delete"
				destructive
				onCancel={() => setDeleting(undefined)}
				onConfirm={() => {
					setMails((current) => current.filter((mail) => mail !== deleting));
					setDeleting(undefined);
				}}
			/>
		</>
	);
}
