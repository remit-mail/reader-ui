import { ArrowLeft } from "../icons.js";
import { Button } from "./ui/button.js";

export interface PhoneReadingHeaderProps {
	subject: string;
	/** Back to the list, at the place the reader left it. */
	onBack: () => void;
}

/**
 * The top line of an open email on a phone. A long subject takes a second line,
 * because nothing below repeats it.
 */
export function PhoneReadingHeader({
	subject,
	onBack,
}: PhoneReadingHeaderProps) {
	return (
		<header className="flex min-h-12 shrink-0 items-center gap-1 py-0.5 pr-4 pl-1">
			<Button
				variant="ghost"
				size="icon"
				aria-label="Back to the list"
				onClick={onBack}
				className="size-11 self-start [&_svg]:size-5"
			>
				<ArrowLeft />
			</Button>
			<h1 className="line-clamp-2 min-w-0 flex-1 text-[15px]/5 font-label">
				{subject}
			</h1>
		</header>
	);
}
