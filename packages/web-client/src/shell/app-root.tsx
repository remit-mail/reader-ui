import { createRoot, type Root } from "react-dom/client";
import { FatalErrorScreen } from "../components/ui/FatalErrorOverlay";
import { reportFatalError } from "../lib/fatal-error";

/** React empties the page on an error no boundary caught: this fills it again. */
export const createAppRoot = (element: Element): Root => {
	const root = createRoot(element, {
		onUncaughtError: (error, { componentStack }) => {
			console.error(error, componentStack);
			root.render(
				<FatalErrorScreen
					fatal={reportFatalError(error, { componentStack })}
				/>,
			);
		},
	});
	return root;
};
