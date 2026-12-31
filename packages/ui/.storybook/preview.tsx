import type { Preview } from "@storybook/react-vite";
import { basePreview } from "./preview-base.tsx";
import "../src/tokens.css";

const preview: Preview = {
	...basePreview,
	parameters: {
		...basePreview.parameters,
		options: {
			storySort: {
				order: [
					"Primitives",
					"Overlays",
					"Feedback",
					"Layout",
					"Text editing",
					"Design System",
				],
			},
		},
	},
};

export default preview;
