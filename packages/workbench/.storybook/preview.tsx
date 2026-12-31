import type { Preview } from "@storybook/react-vite";
import { initialize, mswLoader } from "msw-storybook-addon";
import { configure } from "storybook/test";
import { handlers } from "../src/mocks/handlers.js";
import { withTheme } from "./theme.tsx";
import "./tailwind.css";

initialize({
	onUnhandledRequest: "bypass",
	quiet: true,
	serviceWorker: { url: "./mockServiceWorker.js" },
});

// A lazy route or editor arrives from the dev server one module at a time, and
// the CI runner's pages share its CPUs, so a healthy story can wait longer than
// Testing Library's one second.
configure({ asyncUtilTimeout: 5000 });

/**
 * The app's three layout tiers, as Storybook viewports so any responsive story
 * can be flipped between them from the toolbar. Widths match the real
 * breakpoints: desktop ≥1024 (sidebar and two panes), tablet 768–1023 and phone (one pane,
 * list or conversation; the phone is an iPhone 14 frame).
 *
 * `mobileNarrow` is a common Android width, where a row of buttons runs out of
 * room first.
 *
 * `mobileShort` is the same phone tier at the smallest height a real device
 * leaves for the page — Android Chrome with its address bar and the system nav
 * showing (411×759, from #405). Anything sized off the viewport height is
 * tightest here, so a surface with a `dvh` ceiling gets a story pinned to it.
 *
 * `laptopShort` is the desktop tier at a laptop's real page height rather than
 * a monitor's — 1512×827, the MacBook the config import wizard was found
 * unusable on (#1021). Wide enough to be nobody's idea of a small screen, and
 * short enough that a long step runs off the bottom.
 */
const appViewports = {
	desktop: {
		name: "Desktop",
		type: "desktop",
		styles: { width: "1440px", height: "900px" },
	},
	tablet: {
		name: "Tablet",
		type: "tablet",
		styles: { width: "834px", height: "1112px" },
	},
	mobile: {
		name: "Mobile",
		type: "mobile",
		styles: { width: "390px", height: "844px" },
	},
	mobileNarrow: {
		name: "Mobile (narrow)",
		type: "mobile",
		styles: { width: "360px", height: "800px" },
	},
	mobileShort: {
		name: "Mobile (short)",
		type: "mobile",
		styles: { width: "411px", height: "759px" },
	},
	laptopShort: {
		name: "Laptop (short)",
		type: "desktop",
		styles: { width: "1512px", height: "827px" },
	},
	twoPane: {
		name: "Two-pane",
		type: "desktop",
		styles: { width: "1100px", height: "760px" },
	},
} as const;

const preview: Preview = {
	parameters: {
		layout: "fullscreen",
		controls: { expanded: true },
		viewport: { options: appViewports },
		msw: { handlers },
		options: {
			storySort: {
				order: [
					"Primitives",
					"Overlays",
					"Feedback",
					"Layout",
					"Text editing",
					"Design System",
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
	globalTypes: {
		theme: {
			description: "Light / dark theme",
			defaultValue: "light",
			toolbar: {
				title: "Theme",
				icon: "circlehollow",
				items: [
					{ value: "light", title: "Light", icon: "sun" },
					{ value: "dark", title: "Dark", icon: "moon" },
				],
				dynamicTitle: true,
			},
		},
	},
	initialGlobals: { theme: "light" },
	decorators: [withTheme],
	loaders: [mswLoader],
	// Stories share a browser, and the folder drawer opens on the account whose
	// folder a story before this one opened last.
	beforeEach: () => localStorage.removeItem("remit:last-account"),
};

export default preview;
