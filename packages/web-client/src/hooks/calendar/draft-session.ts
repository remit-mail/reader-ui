/**
 * The one draft the calendar holds, and every way it moves.
 *
 * The quick-create popup, the advanced sidebar and the block on the grid all
 * show this one draft. A new selection moves it rather than opening a second.
 * A press outside the popup removes an untouched draft. A typed one stays until
 * it is saved or cancelled.
 * Nothing here reaches the API or the address: the screen reads the state and
 * runs the save and the navigations itself.
 */
import type { CalendarSlotPick, GuestEntry } from "@remit/ui";
import { v4 as uuidv4 } from "uuid";

export interface SessionDraft {
	/** The new event's own id: every save of this draft sends the same one. */
	eventId: string;
	/** The same for a task, which the popup makes from this draft too. */
	taskId: string;
	range: CalendarSlotPick;
	title: string;
	location: string;
	calendarId: string;
	guests: GuestEntry[];
}

export type DraftStatus = "editing" | "saving" | "failed";

export type DraftSession =
	| { mode: "idle" }
	| {
			mode: "quick";
			draft: SessionDraft;
			/** Something was typed in the popup. */
			typed: boolean;
			status: DraftStatus;
			problem: string;
	  }
	| { mode: "sidebar"; draft: SessionDraft };

/** What a pointer did on the calendar: a click on a slot, or a range dragged. */
export interface SlotGesture {
	type: "click" | "range";
	range: CalendarSlotPick;
}

/** What else is up on the screen, which the session does not own but answers to. */
export interface SessionLayers {
	/** An event popup is open over the grid. */
	eventPopup: boolean;
	/** The advanced sidebar is open, on a new event or a stored one. */
	sidebar: boolean;
	/** The nav slide-over is open on a phone. */
	nav: boolean;
}

export type SessionAction =
	| { type: "gesture"; gesture: SlotGesture; layers: SessionLayers }
	| { type: "new-event"; range: CalendarSlotPick }
	| { type: "outside" }
	| { type: "cancel" }
	| { type: "typed" }
	| { type: "escape"; layers: SessionLayers }
	| { type: "change"; draft: Omit<SessionDraft, "eventId" | "taskId"> }
	| { type: "save" }
	| { type: "saved" }
	| { type: "save-failed"; problem: string }
	| { type: "expand" }
	| { type: "sidebar-range"; range: CalendarSlotPick }
	| { type: "sidebar-closed" };

export const IDLE: DraftSession = { mode: "idle" };

const quick = (draft: SessionDraft): DraftSession => ({
	mode: "quick",
	draft,
	typed: false,
	status: "editing",
	problem: "",
});

const newId = (): string => uuidv4().replaceAll("-", "");

const blank = (range: CalendarSlotPick): SessionDraft => ({
	eventId: newId(),
	taskId: newId(),
	range,
	title: "",
	location: "",
	calendarId: "",
	guests: [],
});

/** Which layer Esc closes: only the top one. */
export type EscapeTarget = "popup" | "event-popup" | "sidebar" | "nav";

export function escapeTarget(
	session: DraftSession,
	layers: SessionLayers,
): EscapeTarget | null {
	if (session.mode === "quick") return "popup";
	if (layers.eventPopup) return "event-popup";
	if (layers.sidebar) return "sidebar";
	if (layers.nav) return "nav";
	return null;
}

/** A finished range: it opens the draft, or moves the one already open. */
function settleRange(
	session: DraftSession,
	range: CalendarSlotPick,
): DraftSession {
	if (session.mode === "quick")
		return {
			...session,
			draft: { ...session.draft, range },
			status: session.status === "saving" ? "saving" : "editing",
		};
	if (session.mode === "sidebar")
		return { ...session, draft: { ...session.draft, range } };
	return quick(blank(range));
}

/** Whether the popup holds something typed. */
export const holdsTyped = (session: DraftSession): boolean =>
	session.mode === "quick" && session.typed;

/** A press outside the popup. The sidebar has its own close. */
function onOutside(session: DraftSession): DraftSession {
	return holdsTyped(session) || session.mode !== "quick" ? session : IDLE;
}

function onGesture(
	session: DraftSession,
	gesture: SlotGesture,
	layers: SessionLayers,
): DraftSession {
	if (gesture.type === "range")
		return layers.sidebar && session.mode !== "sidebar"
			? { mode: "sidebar", draft: blank(gesture.range) }
			: settleRange(session, gesture.range);
	if (session.mode === "quick") return onOutside(session);
	if (session.mode === "sidebar" || layers.sidebar || layers.eventPopup)
		return session;
	return quick(blank(gesture.range));
}

export function draftSessionReducer(
	session: DraftSession,
	action: SessionAction,
): DraftSession {
	switch (action.type) {
		case "gesture":
			return onGesture(session, action.gesture, action.layers);
		case "new-event":
			return quick(blank(action.range));
		case "outside":
			return onOutside(session);
		case "cancel":
			return session.mode === "quick" ? IDLE : session;
		case "typed":
			if (session.mode !== "quick" || session.typed) return session;
			return { ...session, typed: true };
		case "escape":
			return escapeTarget(session, action.layers) === "popup" ? IDLE : session;
		case "change": {
			if (session.mode === "idle") return session;
			const { eventId, taskId } = session.draft;
			return { ...session, draft: { ...action.draft, eventId, taskId } };
		}
		case "save":
			if (session.mode !== "quick") return session;
			return { ...session, status: "saving", problem: "" };
		case "saved":
			return IDLE;
		case "save-failed":
			if (session.mode !== "quick") return session;
			return { ...session, status: "failed", problem: action.problem };
		case "expand":
			if (session.mode !== "quick") return session;
			return { mode: "sidebar", draft: session.draft };
		case "sidebar-range":
			if (session.mode === "sidebar")
				return { ...session, draft: { ...session.draft, range: action.range } };
			return { mode: "sidebar", draft: blank(action.range) };
		case "sidebar-closed":
			return session.mode === "sidebar" ? IDLE : session;
	}
}
