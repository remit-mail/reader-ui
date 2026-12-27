import type { ReactNode } from "react";
import { ChevronDown } from "../icons.js";
import type { AddressEntry } from "./compose-address-field.js";
import { Button } from "./ui/button.js";

export interface ComposeHeaderProps {
	/**
	 * The recipient rows would eat the writing surface: a phone's keyboard is up,
	 * or a reply filled them in already. The header collapses to one line of what
	 * they hold.
	 */
	collapsed?: boolean;
	/** One line of what the collapsed header stands in for. */
	summary?: string;
	/** The address it goes out from. It keeps its place when the summary is long. */
	summaryFrom?: string;
	/**
	 * Puts the recipient rows back. Required, because the collapsed line is the
	 * only way to Cc, Bcc and the subject while the header is folded, and a
	 * bar that looks pressable and is not is the failure this replaces.
	 */
	onExpand: () => void;
	from: ReactNode;
	to: ReactNode;
	/** Present once the field has been revealed; absent leaves the reveal button. */
	cc?: ReactNode;
	bcc?: ReactNode;
	subject: ReactNode;
	onShowCc: () => void;
	onShowBcc: () => void;
}

const RevealButton = ({
	label,
	onClick,
}: {
	label: string;
	onClick: () => void;
}) => (
	<Button
		variant="ghost"
		size="xs"
		onClick={onClick}
		className="-ml-2.25 text-muted-foreground"
	>
		{label}
	</Button>
);

export const composeHeaderSummary = ({
	to,
	cc,
	bcc,
	subject,
}: {
	to: readonly AddressEntry[];
	cc: readonly AddressEntry[];
	bcc: readonly AddressEntry[];
	subject: string;
}): string => {
	const chips: string[] = [];
	if (to.length > 0)
		chips.push(`To: ${to.map((a) => a.displayName ?? a.email).join(", ")}`);
	if (cc.length > 0) chips.push(`Cc: ${cc.length}`);
	if (bcc.length > 0) chips.push(`Bcc: ${bcc.length}`);
	if (subject) chips.push(subject);
	return chips.join(" · ");
};

/**
 * Who the message is going to and what it is about. The fields are slots: the
 * app fills them with the wired address and account controls, a story with
 * static ones, and both get the same layout, the same Cc/Bcc reveal and the
 * same collapsed line.
 */
export const ComposeHeader = ({
	collapsed = false,
	summary = "",
	summaryFrom,
	onExpand,
	from,
	to,
	cc,
	bcc,
	subject,
	onShowCc,
	onShowBcc,
}: ComposeHeaderProps) => {
	if (collapsed) {
		return (
			<button
				type="button"
				onClick={onExpand}
				className="flex min-h-11 w-full items-center gap-2 overflow-hidden border-b border-border px-3 py-1.5 text-left transition-colors hover:bg-muted"
				data-testid="compose-header-collapsed"
			>
				<span className="truncate text-xs text-muted-foreground">
					{summary || "…"}
				</span>
				{summaryFrom && (
					<span className="max-w-1/2 shrink-0 truncate text-xs text-muted-foreground">
						From: {summaryFrom}
					</span>
				)}
				<span className="sr-only">Show recipients and subject</span>
				<ChevronDown
					className="ml-auto size-4 shrink-0 text-muted-foreground"
					aria-hidden="true"
				/>
			</button>
		);
	}

	return (
		<div className="space-y-1 px-3 py-2 border-b border-border">
			{from}
			{to}
			{cc ?? (
				<div className="flex gap-2 pl-14">
					<RevealButton label="Cc" onClick={onShowCc} />
					<RevealButton label="Bcc" onClick={onShowBcc} />
				</div>
			)}
			{cc && !bcc && (
				<div className="pl-14">
					<RevealButton label="Bcc" onClick={onShowBcc} />
				</div>
			)}
			{bcc}
			{subject}
		</div>
	);
};
