import type { Preview } from "@storybook/react-vite";
import { initialize, mswLoader } from "msw-storybook-addon";
import { configure } from "storybook/test";
import { uiPreview } from "../../ui/.storybook/preview-base.tsx";
import { handlers } from "../src/mocks/handlers.js";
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

const preview: Preview = {
	...uiPreview,
	parameters: { ...uiPreview.parameters, msw: { handlers } },
	loaders: [mswLoader],
};

export default preview;
