/** The name index `in:` tokens resolve against, over every account's folders. */
import type { RemitImapAccountResponse } from "@remit/api-http-client/types.gen.ts";
import { useMemo } from "react";
import { buildMailboxNameIndex } from "../lib/search-token-index";
import { useFoldersByAccount } from "./useSidebar";

export function useMailboxNameIndex(
	accounts: RemitImapAccountResponse[],
): ReadonlyMap<string, string> {
	const { foldersByAccount } = useFoldersByAccount(accounts);
	return useMemo(
		() => buildMailboxNameIndex(foldersByAccount),
		[foldersByAccount],
	);
}
