/**
 * How many read and star changes this tab has sent.
 *
 * The server accepts such a change before the mail server has it, and puts the
 * mail back without a word when the mail server refuses. So the lists and the
 * counts read right after a change can be wrong a moment later, and
 * `SyncRoundTracker` uses this number to tell that they have to be read again.
 *
 * Module state, like the hot sync window: a bulk run changes mail while no mail
 * screen is open.
 */
let sent = 0;

export const noteFlagChange = (): void => {
	sent += 1;
};

export const flagChangeCount = (): number => sent;

export const __resetFlagChanges = (): void => {
	sent = 0;
};
