import { MailOpen } from "../icons.js";
import {
	Empty,
	EmptyDescription,
	EmptyHeader,
	EmptyMedia,
	EmptyTitle,
} from "./ui/empty.js";
import { Kbd } from "./ui/kbd.js";

/** The reading pane of a list with nothing open, and the keys that open a row. */
export function NoThreadSelected() {
	return (
		<Empty className="h-full">
			<EmptyHeader>
				<EmptyMedia variant="icon">
					<MailOpen />
				</EmptyMedia>
				<EmptyTitle>Select a thread to read</EmptyTitle>
				<EmptyDescription>
					<Kbd>j</Kbd> / <Kbd>k</Kbd> to move, <Kbd>Enter</Kbd> to open
				</EmptyDescription>
			</EmptyHeader>
		</Empty>
	);
}
