/** What the intelligence specs share: the open message, a settle and the panel. */

import type { DomHarness } from "./dom";

export const THREAD_ID = "thread-1";
export const MESSAGE_ID = "msg-1";

/** What the reading pane reads each message's own headers and body from. */
export const describedMessage = {
	messageId: MESSAGE_ID,
	envelope: {
		from: [
			{
				addressId: "addr-1",
				name: "Northwind Parcels",
				email: "delivery.notice@gmail.example",
			},
		],
		to: [],
		cc: [],
		bcc: [],
	},
	bodyParts: [],
};

/** Let the router commit, the queries land, and the render that follows run. */
export const settle = async (mounted: DomHarness): Promise<void> => {
	await mounted.flush();
	await mounted.wait(20);
	await mounted.flush();
};

/** The intelligence panel, by the role and label it publishes. */
export const intelligenceDrawer = (mounted: DomHarness): HTMLElement | null =>
	mounted.query('[role="dialog"][aria-label="Message details"]');
