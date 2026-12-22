/**
 * The mailboxId → folder map search results resolve their provenance against.
 * See `lib/result-folder.ts`.
 *
 * The read state travels with the index: a folder label cut on a delimiter that
 * has not arrived is wrong rather than late, so a surface that names folders can
 * wait for this, and say so when it fails.
 */
import type { RemitImapAccountResponse } from "@remit/api-http-client/types.gen.ts";
import { useMemo } from "react";
import {
	buildResultFolderIndex,
	type ResultFolderIndex,
} from "../lib/result-folder";
import { useFoldersByAccount } from "./useSidebar";

export interface ResultFolderIndexState {
	index: ResultFolderIndex;
	isPending: boolean;
	/** Why the folders never loaded, or null. */
	error: unknown;
}

export function useResultFolderIndex(
	accounts: RemitImapAccountResponse[],
): ResultFolderIndexState {
	const { foldersByAccount, isPending, isError, error } =
		useFoldersByAccount(accounts);

	const index = useMemo(
		() =>
			buildResultFolderIndex(
				accounts.map((account, i) => ({
					folderAppointments: account.folderAppointments,
					mailboxes: foldersByAccount[i] ?? [],
				})),
			),
		[accounts, foldersByAccount],
	);

	return { index, isPending, error: isError ? error : null };
}
