import {
	accountDetailOperationsUpdateAccountMutation,
	configOperationsGetConfigQueryKey,
} from "@remit/api-http-client/@tanstack/react-query.gen.ts";
import type { RemitImapAccountResponse } from "@remit/api-http-client/types.gen.ts";
import {
	ALL_MAIL,
	Button,
	FailureAlert,
	formatErrorMessage,
	type MailAge,
	MailAgeField,
	mailAgeError,
	syncMonthsOf,
} from "@remit/ui";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";

const mailAgeOf = (syncMonths: number): MailAge =>
	syncMonths > 0 ? { limited: true, months: String(syncMonths) } : ALL_MAIL;

/** Under the mail switch of an account, or alone when it has no switch. */
export function AccountMailAge({
	account: { accountId, syncMonths },
}: {
	account: Pick<RemitImapAccountResponse, "accountId" | "syncMonths">;
}) {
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

	const saved = mailAgeOf(syncMonths);
	const value = edited ?? saved;
	const changed =
		value.limited !== saved.limited ||
		(value.limited && value.months !== saved.months);

	return (
		<form
			noValidate
			className="mt-1"
			onSubmit={(event) => {
				event.preventDefault();
				const wrong = mailAgeError(value);
				setError(wrong);
				if (wrong || !changed || save.isPending) return;
				save.mutate({
					path: { accountId },
					body: { syncMonths: syncMonthsOf(value) },
				});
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
