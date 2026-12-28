import {
	accountDetailOperationsUpdateAccountMutation,
	configOperationsGetConfigQueryKey,
} from "@remit/api-http-client/@tanstack/react-query.gen.ts";
import type {
	RemitImapAccountResponse,
	RemitImapUpdateAccountInput,
} from "@remit/api-http-client/types.gen.ts";
import {
	Button,
	FailureAlert,
	formatErrorMessage,
	type MailAge,
	MailAgeField,
	mailAgeError,
	mailAgeOf,
	sameMailAge,
	syncFromOf,
} from "@remit/ui";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import type { SyncFrom } from "../../lib/sync-from";

/** Under the mail switch of an account, or alone when it has no switch. */
export function AccountMailAge({
	account,
}: {
	account: RemitImapAccountResponse;
}) {
	const { accountId, syncFrom } = account as typeof account & SyncFrom;
	const queryClient = useQueryClient();
	const [edited, setEdited] = useState<MailAge>();
	const [error, setError] = useState<string>();
	const save = useMutation({
		...accountDetailOperationsUpdateAccountMutation(),
		onSuccess: async () => {
			await queryClient.invalidateQueries({
				queryKey: configOperationsGetConfigQueryKey(),
			});
			setEdited(undefined);
		},
	});

	const saved = mailAgeOf(syncFrom);
	const value = edited ?? saved;
	const changed = !sameMailAge(value, saved);

	return (
		<form
			noValidate
			className="mt-1"
			onSubmit={(event) => {
				event.preventDefault();
				const wrong = mailAgeError(value);
				setError(wrong);
				if (wrong || !changed || save.isPending) return;
				const body: RemitImapUpdateAccountInput & SyncFrom = {
					syncFrom: syncFromOf(value),
				};
				save.mutate({ path: { accountId }, body });
			}}
		>
			<MailAgeField
				value={value}
				error={error}
				onChange={(next) => {
					setError(undefined);
					setEdited(next);
				}}
			/>
			{changed && (
				<Button
					type="submit"
					className="mt-2 h-11 desktop:h-8"
					disabled={save.isPending}
				>
					Save
				</Button>
			)}
			{save.error && (
				<FailureAlert
					className="mt-2"
					title="Couldn't save how much mail to sync"
					error={formatErrorMessage(save.error)}
				/>
			)}
		</form>
	);
}
