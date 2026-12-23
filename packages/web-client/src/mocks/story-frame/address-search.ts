import { http } from "msw";
import { mailHandlers } from "./mail-handlers";
import { type MailWorld, senderAddress } from "./mail-world";

/**
 * A world that knows its senders as contacts, and whose address search can be
 * held back: from `hold` until `answer`, no search gets its answer.
 */
export const heldAddressSearch = (world: MailWorld) => {
	const senders = world.threads.map(senderAddress);
	const contacts = new Map(senders.map((sender) => [sender.addressId, sender]));
	let answer = () => {};
	let answered = Promise.resolve();
	return {
		handlers: [
			// It answers nothing itself, so the search below does once this is done.
			http.get("/api/addresses/search", () => answered),
			...mailHandlers({ ...world, addresses: [...contacts.values()] }),
		],
		hold: () => {
			answered = new Promise((resolve) => {
				answer = resolve;
			});
		},
		answer: () => answer(),
	};
};
