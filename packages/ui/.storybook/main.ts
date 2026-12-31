import type { StorybookConfig } from "@storybook/react-vite";

const config: StorybookConfig = {
	stories: ["../src/**/*.stories.@(ts|tsx)"],
	addons: ["@storybook/addon-vitest"],
	framework: { name: "@storybook/react-vite", options: {} },
	core: { disableTelemetry: true },
	async viteFinal(config) {
		const { spellcheckPlugin } = await import(
			"../../web-client/spellcheck/vite-plugin.ts"
		);
		const { default: tailwindcss } = await import("@tailwindcss/vite");
		return {
			...config,
			// The spellcheck stories drive the real worker, which fetches the engine
			// and the dictionaries the same way the app does.
			plugins: [...(config.plugins ?? []), tailwindcss(), spellcheckPlugin()],
		};
	},
};

export default config;
