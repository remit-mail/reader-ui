import type { AccountService } from "./account-service-choice.js";

/**
 * How every surface names a service an account has switched off. One wording,
 * so an account list, a picker and the sidebar say the same thing about the
 * same account.
 */
export const ACCOUNT_SERVICE_OFF_LABEL: Record<AccountService, string> = {
	Mail: "mail sync off",
	Calendar: "calendar sync off",
};
