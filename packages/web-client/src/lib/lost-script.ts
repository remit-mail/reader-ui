import { ApiError } from "./api";

let lost = false;
window.addEventListener("vite:preloadError", () => {
	lost = true;
});

/**
 * What an error page says went wrong. A script that did not arrive reaches it as
 * an error of the router, in words for a programmer. The server's own words stay.
 */
export const pageError = (error: unknown): unknown =>
	lost && !(error instanceof ApiError)
		? "Check your connection and try again."
		: error;
