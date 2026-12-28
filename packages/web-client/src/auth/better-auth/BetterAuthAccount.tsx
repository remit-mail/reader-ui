import { authClient, signOutBetterAuth } from "../better-auth-config";
import type { AuthAccountProps } from "../provider";

/** better-auth identity for the account affordances. */
export const BetterAuthAccount = ({
	children,
	fallback = null,
}: AuthAccountProps) => {
	const { data: session } = authClient.useSession();

	if (!session) {
		return <>{fallback}</>;
	}

	return (
		<>
			{children({
				email: session.user.email ?? null,
				signOut: signOutBetterAuth,
			})}
		</>
	);
};
