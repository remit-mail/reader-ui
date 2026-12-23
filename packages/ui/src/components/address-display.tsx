import { useState } from "react";
import { ChevronDown, ChevronRight } from "../icons.js";
import { Button } from "./ui/button.js";

/**
 * Minimal address shape the display needs. Structurally compatible with the
 * generated `RemitImapEnvelopeAddressResponse` so call sites can pass envelope
 * addresses straight through, but the kit owns no app types.
 */
export interface EnvelopeAddress {
	displayName?: string;
	normalizedEmail: string;
}

const AddressDisplay = ({ address }: { address: EnvelopeAddress }) =>
	address.displayName ? (
		<span>
			<span className="text-foreground">{address.displayName}</span>
			<span className="text-muted-foreground">
				{" "}
				&lt;{address.normalizedEmail}&gt;
			</span>
		</span>
	) : (
		<span className="text-foreground">{address.normalizedEmail}</span>
	);

export interface AddressListProps {
	label: string;
	addresses: EnvelopeAddress[];
}

export const AddressList = ({ label, addresses }: AddressListProps) => {
	const [expanded, setExpanded] = useState(false);

	if (addresses.length === 0) return null;

	const hasMany = addresses.length > 3;

	return (
		<div className="flex gap-2 text-dense">
			<span className="text-muted-foreground shrink-0 w-12">{label}:</span>
			<div className="flex-1 min-w-0">
				{expanded ? (
					<div className="flex flex-wrap gap-1">
						{addresses.map((addr, idx) => (
							// biome-ignore lint/suspicious/noArrayIndexKey: list is static, no stable id
							<span key={idx}>
								<AddressDisplay address={addr} />
								{idx < addresses.length - 1 && ", "}
							</span>
						))}
					</div>
				) : (
					<div className="truncate">
						{addresses.map((addr, idx) => (
							// biome-ignore lint/suspicious/noArrayIndexKey: list is static, no stable id
							<span key={idx}>
								<AddressDisplay address={addr} />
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
