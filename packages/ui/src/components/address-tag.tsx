import { X } from "../icons.js";
import { cn } from "../lib/cn.js";
import { Button } from "./ui/button.js";

export interface AddressTagProps {
	email: string;
	displayName?: string;
	onRemove: () => void;
	className?: string;
}

/**
 * Dismissible recipient chip for compose fields and filter UIs. Shows the
 * display name when present, falling back to the bare address, and truncates
 * to keep long addresses from breaking the field layout.
 */
export const AddressTag = ({
	email,
	displayName,
	onRemove,
	className,
}: AddressTagProps) => (
	<span
		className={cn(
			"inline-flex items-center gap-1 px-2 py-0.5 rounded-full tint [--c:var(--fabric-accent)] text-dense max-w-[200px]",
			className,
		)}
	>
		<span className="truncate">{displayName || email}</span>
		<Button
			variant="ghost"
			size="icon-xs"
			onClick={onRemove}
			className="size-4 rounded-full hover:bg-muted-foreground/20"
			aria-label={`Remove ${email}`}
		>
			<X className="size-3" />
		</Button>
	</span>
);
