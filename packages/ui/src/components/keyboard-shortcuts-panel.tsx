import { Fragment } from "react";
import { KEY_HINT_GROUPS } from "../lib/keymap.js";
import { SidePanel } from "./side-panel.js";
import { Kbd } from "./ui/kbd.js";

export interface KeyboardShortcutsPanelProps {
	isOpen: boolean;
	onClose: () => void;
}

/** Every binding in the keymap, so what it shows is what the keys do. */
export const KeyboardShortcutsPanel = ({
	isOpen,
	onClose,
}: KeyboardShortcutsPanelProps) => (
	<SidePanel open={isOpen} onClose={onClose} title="Keyboard shortcuts">
		{KEY_HINT_GROUPS.map((group) => (
			<section key={group.title} className="grid gap-2 pt-2">
				<h3 className="font-label">{group.title}</h3>
				{group.hints.map((hint) => (
					<div
						key={`${hint.action}-${hint.keys.join("+")}`}
						className="flex items-center justify-between gap-4 text-sm"
					>
						{hint.description}
						<span className="flex shrink-0 items-center gap-1">
							{hint.keys.map((key, index) => (
								<Fragment key={key}>
									{index > 0 && hint.keys[0] === "g" && (
										<span className="text-xs text-faint">then</span>
									)}
									<Kbd>{key}</Kbd>
								</Fragment>
							))}
						</span>
					</div>
				))}
			</section>
		))}
	</SidePanel>
);
