/**
 * The day from which an account reads its mail, which the server knows and the
 * published `@remit/api-http-client` doesn't yet. The next raise of that package
 * has the field, and removes this type.
 */
export interface SyncFrom {
	/** The first moment of the day with its offset, or empty for all mail. */
	syncFrom: string;
}
