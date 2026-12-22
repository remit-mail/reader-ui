import {
	Authenticator,
	createTheme,
	ThemeProvider,
	useAuthenticator,
} from "@aws-amplify/ui-react";
import {
	Alert,
	AlertDescription,
	AlertTitle,
	AuthCard,
	AuthFooter,
	AuthHero,
} from "@remit/ui";
import { TriangleAlert } from "@remit/ui/icons";
import type { ReactNode } from "react";
import { AppShellSkeleton } from "../../components/layout/AppShellSkeleton";
import { authFooterNote } from "../account-menu-mode";
import { isCognitoConfigured } from "../amplify-config";

interface CognitoShellProps {
	children: ReactNode;
}

/* Fabric's sans stack, spelled out because Amplify copies it into its own
   variables, where `inherit` would pick up Amplify's default font. */
const FONT = '"Inter Variable", ui-sans-serif, system-ui, sans-serif';

const cssVar = (name: string): string => `var(${name})`;

/* Fabric's semantic vars (tokens.css declares these on :root).
   We reference the raw vars — not the Tailwind `--color-*` aliases —
   because the `@theme inline` block inlines those into utilities rather
   than guaranteeing them as custom properties. */
const BRAND = cssVar("--primary");
const BRAND_HOVER = "color-mix(in srgb, var(--primary) 90%, transparent)";
const BRAND_SOFT =
	"color-mix(in srgb, var(--fabric-primary) var(--fabric-tint), var(--fabric-surface))";
const BRAND_FG = cssVar("--primary-foreground");
const CARD_BG = cssVar("--card");
const CARD_FG = cssVar("--foreground");
const PAGE_BG = cssVar("--muted");
const MUTED_FG = cssVar("--muted-foreground");
const BORDER = cssVar("--border");
const INPUT_BORDER = cssVar("--input");

const remitTheme = createTheme({
	name: "remit",
	tokens: {
		colors: {
			brand: {
				primary: {
					10: { value: BRAND_SOFT },
					20: { value: BRAND_SOFT },
					40: { value: BRAND },
					60: { value: BRAND },
					80: { value: BRAND },
					90: { value: BRAND },
					100: { value: BRAND },
				},
			},
			background: {
				primary: { value: CARD_BG },
				secondary: { value: PAGE_BG },
			},
			font: {
				primary: { value: CARD_FG },
				secondary: { value: MUTED_FG },
				tertiary: { value: MUTED_FG },
				interactive: { value: BRAND },
				inverse: { value: BRAND_FG },
				hover: { value: BRAND },
				focus: { value: BRAND },
				active: { value: BRAND },
			},
			border: {
				primary: { value: BORDER },
				secondary: { value: BORDER },
				focus: { value: BRAND },
			},
		},
		fonts: {
			default: {
				variable: { value: FONT },
				static: { value: FONT },
			},
		},
		radii: {
			/* Literal values from the Fabric radius scale (5/7/11/15px).
			   Tailwind's `@theme inline` only emits theme variables that are
			   referenced from compiled CSS — var(--radius-*) lookups from
			   this JS theme object are invisible to its scanner, so they
			   would resolve to nothing at runtime. */
			small: { value: "5px" },
			medium: { value: "5px" },
			large: { value: "7px" },
		},
		components: {
			authenticator: {
				router: {
					borderColor: { value: BORDER },
					borderWidth: { value: "1px" },
					boxShadow: {
						value:
							"0 10px 30px -10px rgb(15 23 42 / 0.18), 0 4px 12px -6px rgb(15 23 42 / 0.1)",
					},
					backgroundColor: { value: CARD_BG },
				},
				form: {
					padding: { value: "1.75rem" },
				},
				orContainer: {
					color: { value: MUTED_FG },
				},
			},
			button: {
				color: { value: CARD_FG },
				primary: {
					backgroundColor: { value: BRAND },
					color: { value: BRAND_FG },
					_hover: {
						backgroundColor: { value: BRAND_HOVER },
						color: { value: BRAND_FG },
					},
					_focus: {
						backgroundColor: { value: BRAND },
						color: { value: BRAND_FG },
					},
					_active: {
						backgroundColor: { value: BRAND },
						color: { value: BRAND_FG },
					},
				},
				link: {
					color: { value: BRAND },
					_hover: {
						color: { value: BRAND },
						backgroundColor: { value: "transparent" },
					},
					_focus: {
						color: { value: BRAND },
						backgroundColor: { value: "transparent" },
					},
					_active: {
						color: { value: BRAND },
						backgroundColor: { value: "transparent" },
					},
				},
			},
			fieldcontrol: {
				color: { value: CARD_FG },
				borderColor: { value: INPUT_BORDER },
				_focus: {
					borderColor: { value: BRAND },
					boxShadow: { value: `0 0 0 2px ${BRAND}` },
				},
			},
			field: {
				label: {
					color: { value: CARD_FG },
				},
			},
			tabs: {
				borderColor: { value: BORDER },
				item: {
					color: { value: MUTED_FG },
					backgroundColor: { value: "transparent" },
					_active: {
						color: { value: BRAND },
						borderColor: { value: BRAND },
						backgroundColor: { value: "transparent" },
					},
					_hover: {
						color: { value: BRAND },
					},
					_focus: {
						color: { value: BRAND },
					},
				},
			},
			heading: {
				color: { value: CARD_FG },
			},
			text: {
				color: { value: CARD_FG },
			},
		},
	},
});

// Amplify's default placeholders are title-case ("Enter your Username"); the
// design + app copy convention is lowercase (#883).
const authFormFields = {
	signIn: {
		username: { placeholder: "Enter your username" },
		password: { placeholder: "Enter your password" },
	},
	signUp: {
		username: { placeholder: "Enter your username" },
		password: { placeholder: "Enter your password" },
		confirm_password: { placeholder: "Confirm your password" },
	},
};

const LocalDevBanner = () => (
	<div className="shrink-0 px-2 pt-2">
		<Alert className="*:[svg]:text-warning">
			<TriangleAlert aria-hidden="true" />
			<AlertTitle>Local dev</AlertTitle>
			<AlertDescription>
				<span className="hidden sm:inline">
					Cognito not configured. Set VITE_COGNITO_USER_POOL_ID and
					VITE_COGNITO_CLIENT_ID in .env.local to enable sign-in.
				</span>
				<span className="sm:hidden">No Cognito; signed out</span>
			</AlertDescription>
		</Alert>
	</div>
);

const CognitoAuthFooter = () => (
	<AuthFooter
		note={authFooterNote({
			betterAuthEnabled: false,
			cognitoConfigured: isCognitoConfigured(),
		})}
	/>
);

const SignInGate = ({ children }: { children: ReactNode }) => {
	const { authStatus } = useAuthenticator((ctx) => [ctx.authStatus]);

	if (authStatus === "authenticated") {
		return <>{children}</>;
	}

	// While Amplify hydrates a stored session, render the app-shell skeleton
	// instead of flashing the sign-in form (or a blank screen) — most returning
	// users resolve to `authenticated` and never see the form.
	if (authStatus === "configuring") {
		return <AppShellSkeleton />;
	}

	return (
		<ThemeProvider theme={remitTheme}>
			<AuthCard>
				<AuthHero />
				<Authenticator
					hideSignUp={false}
					formFields={authFormFields}
					components={{ Footer: CognitoAuthFooter }}
				/>
			</AuthCard>
		</ThemeProvider>
	);
};

export const CognitoSessionGate = ({ children }: CognitoShellProps) => {
	if (!isCognitoConfigured()) {
		return (
			<div className="flex h-dvh flex-col">
				<LocalDevBanner />
				<div className="min-h-0 flex-1">{children}</div>
			</div>
		);
	}

	return <SignInGate>{children}</SignInGate>;
};

export const CognitoProvider = ({ children }: CognitoShellProps) =>
	isCognitoConfigured() ? (
		<Authenticator.Provider>{children}</Authenticator.Provider>
	) : (
		<>{children}</>
	);
