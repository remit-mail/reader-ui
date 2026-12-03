import type { Meta, StoryObj } from "@storybook/react-vite";
import { QueryClient } from "@tanstack/react-query";
import { HttpResponse, http } from "msw";
import { Fragment } from "react";
import { expect, within } from "storybook/test";
import { OfflineProvider } from "./OfflineProvider";
import { OfflineRuntime } from "./offline-runtime";
import {
	OFFLINE_FORMAT,
	offlineRecord,
	type Partition,
	writeOfflineRecord,
} from "./offline-store";

const stale: Partition = {
	key: "tenant-a",
	generation: "stale-generation",
	format: OFFLINE_FORMAT - 1,
	epoch: "stale-epoch",
};
const staleCache = `remit-content-v${stale.format}-tenant-a-${stale.generation}`;

const meta = {
	title: "Playground/Shipped/Downloads/Format change",
	render: () => (
		<OfflineProvider
			runtime={
				new OfflineRuntime({
					sessionUrl: "/api/session",
					reauthenticate: () => {},
				})
			}
			client={new QueryClient()}
			gate={Fragment}
		>
			<p>Inbox</p>
		</OfflineProvider>
	),
	parameters: {
		msw: {
			handlers: [
				http.get("/api/session", () =>
					HttpResponse.json({ partitionKey: stale.key }),
				),
			],
		},
	},
	beforeEach: async () => {
		await writeOfflineRecord("epoch", stale.epoch);
		await writeOfflineRecord("partition", stale);
		await writeOfflineRecord(`queries:${stale.generation}`, { stale: true });
		await caches.open(staleCache);
	},
} satisfies Meta;
export default meta;
type Story = StoryObj<typeof meta>;
export const OlderDownloadsWiped: Story = {
	play: async ({ canvasElement }) => {
		await expect(await within(canvasElement).findByText("Inbox")).toBeVisible();
		const partition = await offlineRecord<Partition>("partition");
		await expect(partition?.format).toBe(OFFLINE_FORMAT);
		await expect(partition?.generation).not.toBe(stale.generation);
		await expect(
			await offlineRecord(`queries:${stale.generation}`),
		).toBeUndefined();
		await expect(await caches.has(staleCache)).toBe(false);
	},
};
