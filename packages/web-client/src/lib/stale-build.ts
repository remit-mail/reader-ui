import { APP_SHA } from "./app-info";
import { canUpdate, registerUpdateBlocker } from "./pwa-update";
import { claimReload, type ReloadGuard, sessionStore } from "./session-storage";

export interface StaleBuildPorts {
	reload: () => void;
	guard: ReloadGuard | null;
	commit: string;
}

export const reloadOnceForChunkFailure = ({
	reload,
	guard,
	commit,
}: StaleBuildPorts): boolean => {
	if (guard === null || !canUpdate() || !claimReload(guard, commit))
		return false;
	reload();
	return true;
};

export const installStaleBuildReload = (
	pendingWrites: () => boolean,
	signal?: AbortSignal,
): void => {
	registerUpdateBlocker(pendingWrites);
	window.addEventListener(
		"vite:preloadError",
		(event) => {
			const reloaded = reloadOnceForChunkFailure({
				reload: () => window.location.reload(),
				guard: sessionStore(),
				commit: APP_SHA,
			});
			if (reloaded) event.preventDefault();
		},
		{ signal },
	);
};
