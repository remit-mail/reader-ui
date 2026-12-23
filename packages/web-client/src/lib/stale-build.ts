import { entryScript } from "./app-info";
import { canUpdate, registerUpdateBlocker } from "./pwa-update";
import { claimReload, type ReloadGuard, sessionStore } from "./session-storage";

export interface StaleBuildPorts {
	reload: () => void;
	guard: ReloadGuard | null;
	/** The entry script this page runs. */
	scripts: string | undefined;
}

export const reloadOnceForChunkFailure = ({
	reload,
	guard,
	scripts,
}: StaleBuildPorts): boolean => {
	if (guard === null || !canUpdate() || !claimReload(guard, String(scripts)))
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
				scripts: entryScript(),
			});
			if (reloaded) event.preventDefault();
		},
		{ signal },
	);
};
