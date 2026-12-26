import { MessageListOffline } from "@remit/ui";

/** A page's settings weren't read, because there is no connection. Once a page. */
export function SettingsOffline() {
	return (
		<MessageListOffline description="These settings load when you're online." />
	);
}
