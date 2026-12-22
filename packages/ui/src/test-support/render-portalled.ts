import { act, type ReactElement } from "react";
import { createRoot } from "react-dom/client";

/** The markup a panel puts on the body, which a server render leaves out. */
export const renderPortalled = (element: ReactElement): string => {
	const root = createRoot(document.createElement("div"));
	act(() => root.render(element));
	const html = document.body.innerHTML;
	act(() => root.unmount());
	return html;
};
