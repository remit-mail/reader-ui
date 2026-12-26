import type { AddressEntry } from "@remit/ui";

export type RecipientField = "to" | "cc" | "bcc";

const keyOf = (entry: AddressEntry): string => entry.email.toLowerCase();

/**
 * Who the reader added and removed since they asked for this answer. The
 * original can land later than that, and fills the fields around it.
 */
export class RecipientEdits {
	private readonly removed = new Set<string>();
	private readonly added = {
		to: new Map<string, AddressEntry>(),
		cc: new Map<string, AddressEntry>(),
		bcc: new Map<string, AddressEntry>(),
	};

	record(
		field: RecipientField,
		before: readonly AddressEntry[],
		after: readonly AddressEntry[],
	): void {
		const held = new Set(before.map(keyOf));
		const kept = new Set(after.map(keyOf));
		for (const key of held) {
			if (kept.has(key)) continue;
			this.removed.add(key);
			this.added[field].delete(key);
		}
		for (const entry of after) {
			const key = keyOf(entry);
			if (held.has(key)) continue;
			this.removed.delete(key);
			this.added[field].set(key, entry);
		}
	}

	/** Somebody the reader put in one field is not filled into another as well. */
	fill(field: RecipientField, original: AddressEntry[]): AddressEntry[] {
		const isEdited = (key: string) =>
			this.removed.has(key) ||
			Object.values(this.added).some((entries) => entries.has(key));
		return [
			...original.filter((entry) => !isEdited(keyOf(entry))),
			...this.added[field].values(),
		];
	}

	get hasAdded(): boolean {
		return Object.values(this.added).some((entries) => entries.size > 0);
	}

	clear(): void {
		this.removed.clear();
		for (const entries of Object.values(this.added)) entries.clear();
	}
}
