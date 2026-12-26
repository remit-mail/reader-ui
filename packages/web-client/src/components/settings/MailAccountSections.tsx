import { configOperationsGetConfigOptions } from "@remit/api-http-client/@tanstack/react-query.gen.ts";
import type { RemitImapAccountResponse } from "@remit/api-http-client/types.gen.ts";
import { FailureAlert, MessageListOffline, Skeleton } from "@remit/ui";
import { useQuery } from "@tanstack/react-query";
import type { ReactNode } from "react";
import { useNoConnection } from "../../hooks/useNoConnection";
import { whyItFailed } from "../../lib/error-classifier";
import { mailAccountsOf } from "../../lib/sign-in";

/** A settings page's part for each mail account, once the accounts are known. */
export function MailAccountSections({
	children,
}: {
	children: (account: RemitImapAccountResponse) => ReactNode;
}) {
	const query = useQuery(configOperationsGetConfigOptions());
	const isOffline = useNoConnection(query);

	if (isOffline) return <MessageListOffline />;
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

	const accounts = mailAccountsOf(query.data);
	if (accounts.length === 0) {
		return (
			<p className="py-12 text-dense text-muted-foreground">
				No mail accounts configured.
			</p>
		);
	}
	return <div className="space-y-8">{accounts.map(children)}</div>;
}
