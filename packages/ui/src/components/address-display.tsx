import { useState } from "react";
import { BadgeCheck, ChevronDown, ChevronRight } from "../icons.js";
import { Button } from "./ui/button.js";

/**
 * Minimal address shape the display needs. Structurally compatible with the
 * generated `RemitImapEnvelopeAddressResponse` so call sites can pass envelope
 * addresses straight through, but the kit owns no app types.
 */
export interface EnvelopeAddress {
	displayName?: string;
	normalizedEmail: string;
	flags?: {
		trusted?: { value: boolean };
	};
}

export interface AddressDisplayProps {
	address: EnvelopeAddress;
	/**
	 * When true, render a small "trusted sender" checkmark next to the
	 * address. Driven by `address.flags?.trusted?.value === true` upstream
	 * so the check is centralized in the parent that knows the role
	 * (e.g. only From-addresses get the indicator).
	 */
	showTrustedBadge?: boolean;
}

export const AddressDisplay = ({
	address,
	showTrustedBadge = false,
}: AddressDisplayProps) => {
	const badge = showTrustedBadge ? (
		<BadgeCheck
			className="inline-block size-4 ml-1 -mt-0.5 text-success"
			aria-label="Trusted sender"
			data-testid="trusted-sender-badge"
		/>
	) : null;

	if (address.displayName) {
		return (
			<span>
				<span className="text-foreground">{address.displayName}</span>
				<span className="text-muted-foreground">
					{" "}
					&lt;{address.normalizedEmail}&gt;
				</span>
				{badge}
			</span>
		);
	}
	return (
		<span className="text-foreground">
			{address.normalizedEmail}
			{badge}
		</span>
	);
};

export interface AddressListProps {
	label: string;
	addresses: EnvelopeAddress[];
	/**
	 * When true, addresses with `flags.trusted.value === true` render a
	 * green checkmark. Only set this for the From row; trusted-status of
	 * To/Cc senders is irrelevant to the current viewer.
	 */
	showTrustedBadge?: boolean;
}

export const AddressList = ({
	label,
	addresses,
	showTrustedBadge = false,
}: AddressListProps) => {
	const [expanded, setExpanded] = useState(false);

	if (addresses.length === 0) return null;

	const hasMany = addresses.length > 3;

	const renderAddress = (addr: EnvelopeAddress) => {
		const isTrusted = showTrustedBadge && addr.flags?.trusted?.value === true;
		return <AddressDisplay address={addr} showTrustedBadge={isTrusted} />;
	};

	return (
		<div className="flex gap-2 text-dense">
			<span className="text-muted-foreground shrink-0 w-12">{label}:</span>
			<div className="flex-1 min-w-0">
				{expanded ? (
					<div className="flex flex-wrap gap-1">
						{addresses.map((addr, idx) => (
							// biome-ignore lint/suspicious/noArrayIndexKey: list is static, no stable id
							<span key={idx}>
								{renderAddress(addr)}
								{idx < addresses.length - 1 && ", "}
							</span>
						))}
					</div>
				) : (
					<div className="truncate">
						{addresses.map((addr, idx) => (
							// biome-ignore lint/suspicious/noArrayIndexKey: list is static, no stable id
							<span key={idx}>
								{renderAddress(addr)}
								{idx < addresses.length - 1 && ", "}
							</span>
						))}
					</div>
				)}
			</div>
			{hasMany && (
				<Button
					variant="ghost"
					size="icon-xs"
					onClick={(e) => {
						e.stopPropagation();
						setExpanded(!expanded);
					}}
					className="size-4 text-muted-foreground"
					aria-label={expanded ? "Collapse" : "Expand"}
				>
					{expanded ? (
						<ChevronDown className="size-4" />
					) : (
						<ChevronRight className="size-4" />
					)}
				</Button>
			)}
		</div>
	);
};
