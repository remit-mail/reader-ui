import type { RemitImapDescribeMessageResponse } from "@remit/api-http-client/types.gen.ts";
import { useQuery } from "@tanstack/react-query";
import { createFileRoute, Link, Outlet } from "@tanstack/react-router";
import { useSyncExternalStore } from "react";
import { apiFetch } from "../lib/api-fetch";
import { getOfflineRuntime } from "../lib/offline-runtime";

export const Route = createFileRoute("/downloads")({ component: Downloads });

const listDownloads = async (): Promise<RemitImapDescribeMessageResponse[]> => {
	const response = await apiFetch("/api/offline/downloads");
	if (!response.ok)
		throw new Error(
			`Downloaded mail could not be listed (${response.status}). Reload the app.`,
		);
	return response.json();
};

const subscribeNothing = () => () => {};

function Downloads() {
	const runtime = getOfflineRuntime();
	const partition = useSyncExternalStore(
		runtime?.subscribe ?? subscribeNothing,
		() => runtime?.snapshot().partition,
	);
	const offline = !!runtime;
	const controlled = !!navigator.serviceWorker?.controller;
	const { data, error } = useQuery({
		queryKey: ["offline-downloads"],
		queryFn: listDownloads,
		enabled: !!partition && controlled,
		networkMode: "always",
		staleTime: 0,
	});
	return (
		<div className="flex h-full flex-col gap-4 overflow-auto p-4">
			<h1>Downloaded mail</h1>
			<p>
				Previously opened messages remain here when their list pages change.
				Only parts already saved on this device are available offline.
			</p>
			<Link to="/mail/brief">Back to mail</Link>
			{!offline && <p>Offline mail is off on this device.</p>}
			{offline && !controlled && (
				<p>The list of downloaded mail appears after a reload.</p>
			)}
			{error && <p role="alert">{error.message}</p>}
			{data && (
				<ul>
					{data.map(({ message, envelope }) => (
						<li key={message.messageId}>
							<Link
								to="/downloads/$messageId"
								params={{ messageId: message.messageId }}
							>
								{envelope.subject || "(No subject)"}
							</Link>
						</li>
					))}
				</ul>
			)}
			{data?.length === 0 && <p>No downloaded messages yet.</p>}
			<Outlet />
		</div>
	);
}
