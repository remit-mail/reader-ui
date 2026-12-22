import { type ClassValue, clsx } from "clsx";
import { extendTailwindMerge } from "tailwind-merge";

// Unnamed here, Fabric's own sizes and weights read as a text colour and a font
// family, so "text-dense text-muted-foreground" would lose its size. `tint` sets
// both fill and text, so it replaces whichever of the two came before it.
const twMerge = extendTailwindMerge<"tint">({
	extend: {
		classGroups: {
			"font-size": [{ text: ["dense", "body"] }],
			"font-weight": [{ font: ["body", "label", "title", "heading"] }],
			tint: ["tint"],
		},
		conflictingClassGroups: {
			tint: ["bg-color", "text-color"],
			"bg-color": ["tint"],
		},
	},
});

/** Merge conditional class names, de-duplicating conflicting Tailwind utilities. */
export function cn(...inputs: ClassValue[]): string {
	return twMerge(clsx(inputs));
}
