import { useCallback } from "react";
import { useErrorBanners } from "../components/ui/error-banner-context";
import type { OpenDraft } from "../lib/open-draft";
import { noticesAbout } from "./useSaveDraft";

/** What a notice says is old once the message is saved, sent or thrown away. */
export const useDropNotices = () => {
	const { dismissError } = useErrorBanners();
	return useCallback(
		(
			draft: Pick<OpenDraft, "id" | "keptUnder">,
			...steps: ("save" | "send")[]
		) => {
			const about = noticesAbout(draft);
			for (const step of steps) {
				if (about[step]) dismissError(about[step]);
				delete about[step];
			}
		},
		[dismissError],
	);
};
