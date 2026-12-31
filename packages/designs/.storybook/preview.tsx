import type { Preview } from "@storybook/react-vite";
import { initialize, mswLoader } from "msw-storybook-addon";
import { basePreview } from "../../ui/.storybook/preview-base.tsx";
import { handlers } from "../src/mocks/handlers.js";
import "./tailwind.css";

initialize({
	onUnhandledRequest: "bypass",
	quiet: true,
	serviceWorker: { url: "./mockServiceWorker.js" },
});

const preview: Preview = {
	...basePreview,
	parameters: {
		...basePreview.parameters,
		msw: { handlers },
		options: {
			storySort: {
				order: [
					"App",
					"Sign in",
					"Onboarding",
					"Mail",
					"Calendar",
					"Settings",
					"MCP",
				],
			},
		},
	},
	loaders: [mswLoader],
	// Stories share a browser, and the folder drawer opens on the account whose
	// folder a story before this one opened last.
	beforeEach: () => localStorage.removeItem("remit:last-account"),
};

export default preview;
