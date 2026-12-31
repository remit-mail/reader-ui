import { join } from "node:path";
import { storybookTest } from "@storybook/addon-vitest/vitest-plugin";
import { playwright } from "@vitest/browser-playwright";
import { defineConfig } from "vitest/config";

// Two live Chromium contexts is what a 12 GB dev box has room for.
const maxWorkers = process.env.CI ? "100%" : 2;

/** Runs the stories of the Storybook in `packageDir`, served on `port` in development. */
export const storiesConfig = (packageDir: string, port: number) =>
	defineConfig({
		plugins: [
			storybookTest({
				configDir: join(packageDir, ".storybook"),
				storybookUrl: `http://localhost:${port}`,
			}),
		],
		test: {
			name: "storybook",
			maxWorkers,
			browser: {
				enabled: true,
				headless: true,
				provider: playwright({}),
				instances: [{ browser: "chromium" }],
			},
			setupFiles: [join(packageDir, ".storybook/vitest.setup.ts")],
		},
	});
