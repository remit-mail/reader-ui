import type { RemitImapOpenCalendarChange } from "@remit/api-http-client/types.gen.ts";
import { useQuery } from "@tanstack/react-query";
import { useCallback, useEffect, useState } from "react";
import {
	calendarChangesOptions,
	isOnItsWay,
} from "../../hooks/calendar/useCalendarChanges";
import {
	calendarChangeNotice,
	readSeenChanges,
	writeSeenChanges,
} from "../../lib/calendar-change-notice";
import { useErrorBanners } from "../ui/error-banner-context";

const READ_AGAIN_MS = 5_000;

/** Stands until somebody closes it, or changes the event again. */
function CalendarChangeNotice({
	putBack,
	onClose,
}: {
	putBack: RemitImapOpenCalendarChange;
	onClose: (changeId: string) => void;
}) {
	const { pushError, dismissError } = useErrorBanners();
	const { title, detail } = calendarChangeNotice(putBack);
	const { changeId } = putBack.change;
	useEffect(() => {
		const id = pushError({
			title,
			detail,
			target: changeId,
			isNoFault: true,
			onClose: () => onClose(changeId),
		});
		return () => dismissError(id);
	}, [title, detail, changeId, onClose, pushError, dismissError]);
	return null;
}

/**
 * Follows the changes to events that are on their way to a provider, and says on any
 * screen that one was put back.
 *
 * It reads them when the app opens, when somebody comes back to the tab and after a
 * change. Then it reads them every few seconds, for as long as one is on its way. A
 * hidden tab asks nothing.
 */
export function CalendarChangeNotices() {
	const [seen, setSeen] = useState(readSeenChanges);
	const { data } = useQuery({
		...calendarChangesOptions(),
		refetchOnWindowFocus: "always",
		refetchInterval: ({ state }) =>
			state.data?.items.some(isOnItsWay) ? READ_AGAIN_MS : false,
	});
	const see = useCallback((changeId: string) => {
		const now = [...readSeenChanges(), changeId];
		writeSeenChanges(now);
		setSeen(now);
	}, []);
	return data?.items
		.filter((one) => !isOnItsWay(one) && !seen.includes(one.change.changeId))
		.map((putBack) => (
			<CalendarChangeNotice
				key={putBack.change.changeId}
				putBack={putBack}
				onClose={see}
			/>
		));
}
