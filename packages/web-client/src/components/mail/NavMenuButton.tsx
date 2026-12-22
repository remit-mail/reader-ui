import { Button } from "@remit/ui";
import { Menu } from "@remit/ui/icons";
import { isSinglePaneTier, useLayoutTier } from "../../hooks/useLayoutTier";
import { useSetOpenPanel } from "../../routing";

/**
 * Opens the folders sheet from a list's header. On desktop the folders are in
 * the sidebar, so there is nothing to open.
 */
export function NavMenuButton() {
	const setOpenPanel = useSetOpenPanel();
	if (!isSinglePaneTier(useLayoutTier())) return null;
	return (
		<Button
			variant="ghost"
			size="icon-lg"
			onClick={() => setOpenPanel("nav")}
			aria-label="Menu"
			className="-ml-2 size-11 shrink-0"
		>
			<Menu className="size-5" />
		</Button>
	);
}
