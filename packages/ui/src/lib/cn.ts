import { type ClassValue, clsx } from "clsx";
import { extendTailwindMerge } from "tailwind-merge";

// Unnamed here, Fabric's own sizes and weights read as a text colour and a font
// family, so "text-dense text-muted-foreground" would lose its size.
const twMerge = extendTailwindMerge({
	extend: {
		classGroups: {
			"font-size": [{ text: ["dense", "body"] }],
			"font-weight": [{ font: ["body", "label", "title", "heading"] }],
		},
	},
});

/** Merge conditional class names, de-duplicating conflicting Tailwind utilities. */
export function cn(...inputs: ClassValue[]): string {
	return twMerge(clsx(inputs));
}
