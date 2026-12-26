import { configOperationsGetConfigOptions } from "@remit/api-http-client/@tanstack/react-query.gen.ts";
import type { RemitImapAccountResponse } from "@remit/api-http-client/types.gen.ts";
import { FailureAlert, Skeleton } from "@remit/ui";
import {
	type AnyUseQueryOptions,
	useQueries,
	useQuery,
} from "@tanstack/react-query";
import type { ReactNode } from "react";
import { useNoConnection } from "../../hooks/useNoConnection";
import { whyItFailed } from "../../lib/error-classifier";
import { mailAccountsOf } from "../../lib/sign-in";
import { SettingsOffline } from "./SettingsOffline";

/**
 * A settings page's part for each mail account, once the accounts are known. It
 * says for the whole page that there is no connection, so a part doesn't.
 */
export function MailAccountSections({
	lists,
	children,
}: {
	/** What the parts read, each list once. */
	lists: (accounts: RemitImapAccountResponse[]) => AnyUseQueryOptions[];
	children: (account: RemitImapAccountResponse) => ReactNode;
}) {
	const query = useQuery(configOperationsGetConfigOptions());
	const accounts = mailAccountsOf(query.data);
	const isOffline = useNoConnection(
		query,
		...useQueries({ queries: lists(accounts) }),
	);

	if (isOffline && !query.data) return <SettingsOffline />;
	if (query.isPending) {
		return (
			<Skeleton
				className="h-24"
				aria-busy="true"
				aria-label="Loading accounts"
			/>
		);
	}
	if (query.isError) {
		return (
			<FailureAlert
				title="Couldn't load accounts"
				error={whyItFailed(query.error)}
				onRetry={() => {
					query.refetch();
				}}
			/>
		);
	}

	if (accounts.length === 0) {
		return (
			<p className="py-12 text-dense text-muted-foreground">
				No mail accounts configured.
			</p>
		);
	}
	return (
		<div className="space-y-8">
			{isOffline && <SettingsOffline />}
			{accounts.map(children)}
		</div>
	);
}
