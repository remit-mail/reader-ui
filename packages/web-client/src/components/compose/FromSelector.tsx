import { configOperationsGetConfigOptions } from "@remit/api-http-client/@tanstack/react-query.gen.ts";
import type { RemitImapAccountResponse } from "@remit/api-http-client/types.gen.ts";
import {
	PopupContainer,
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from "@remit/ui";
import { useQuery } from "@tanstack/react-query";
import { useContext, useEffect } from "react";

interface FromSelectorProps {
	selectedAccountId?: string;
	onSelect: (account: RemitImapAccountResponse) => void;
}

export const FromSelector = ({
	selectedAccountId,
	onSelect,
}: FromSelectorProps) => {
	const container = useContext(PopupContainer);
	const { data: config } = useQuery({
		...configOperationsGetConfigOptions(),
		staleTime: Infinity,
	});
	const accounts = config?.accounts ?? [];

	// Auto-select the only account when none is selected
	useEffect(() => {
		if (!selectedAccountId && accounts.length === 1 && accounts[0]) {
			onSelect(accounts[0]);
		}
	}, [selectedAccountId, accounts, onSelect]);

	if (accounts.length <= 1) {
		const account = accounts[0];
		if (!account) return null;
		return (
			<div className="flex items-start gap-2">
				{/* biome-ignore lint/a11y/noLabelWithoutControl: decorative label for a read-only value, not a form control */}
				<label className="text-dense text-muted-foreground shrink-0 w-12 pt-1.5">
					From:
				</label>
				<div className="text-dense py-1.5">{account.email}</div>
			</div>
		);
	}

	const resolved = accounts.some((a) => a.accountId === selectedAccountId);

	return (
		<div className="flex items-start gap-2">
			<label
				htmlFor="from-account-selector"
				className="text-dense text-muted-foreground shrink-0 w-12 pt-1.5"
			>
				From:
			</label>
			<Select
				items={accounts.map(({ accountId, email }) => ({
					value: accountId,
					label: email,
				}))}
				value={resolved ? selectedAccountId : null}
				onValueChange={(accountId) => {
					const account = accounts.find((a) => a.accountId === accountId);
					if (account) onSelect(account);
				}}
			>
				<SelectTrigger id="from-account-selector" className="min-w-0 flex-1">
					<SelectValue placeholder="Choose an account" />
				</SelectTrigger>
				<SelectContent container={container}>
					{accounts.map((account) => (
						<SelectItem key={account.accountId} value={account.accountId}>
							{account.email}
						</SelectItem>
					))}
				</SelectContent>
			</Select>
		</div>
	);
};
