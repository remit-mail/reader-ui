import { useEffect, useState } from "react";

/**
 * Whether this browser took the service worker. Only then can it open the app
 * without a connection, so only then does the app offer to save mail.
 */
let workerRegistered: Promise<boolean> | undefined;

/** A host that offers no offline mail never calls this. */
export const installOfflineSupport = (registered: Promise<boolean>): void => {
	workerRegistered = registered;
};

/** Undefined until the browser has answered, and on a host without offline mail. */
export const useOfflineSupport = (): boolean | undefined => {
	const [supported, setSupported] = useState<boolean>();
	useEffect(() => {
		void workerRegistered?.then(setSupported);
	}, []);
	return supported;
};
