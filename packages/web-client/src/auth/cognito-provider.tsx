import { signOut } from "aws-amplify/auth";
import { configureAmplify } from "./amplify-config";
import { CognitoAccount } from "./cognito/CognitoAccount";
import { CognitoProvider, CognitoSessionGate } from "./cognito/CognitoShell";
import { getCognitoToken } from "./cognito/cognito-token";
import type { AuthProvider } from "./provider";

/**
 * Cognito (AWS Amplify) identity. Importing this module is what pulls Amplify
 * into a build — a distributor that composes a different provider never
 * references it, so `aws-amplify` and `@aws-amplify/ui-react` stay out of that
 * bundle.
 */
export const cognitoAuthProvider: AuthProvider = {
	signOut,
	configure: configureAmplify,
	getToken: getCognitoToken,
	Provider: CognitoProvider,
	SessionGate: CognitoSessionGate,
	Account: CognitoAccount,
};
