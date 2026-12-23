import type { AccountService } from "@remit/ui";
import type { SignInProvider } from "../../lib/sign-in";

/** What fits one provider. A provider without an entry gets general words. */
interface ProviderLook {
	/** What a person knows its mail by, for the choice of an account. */
	mailName?: string;
	/** What a service does here, where the usual line isn't true. */
	notes?: Partial<Record<AccountService, string>>;
	/** On the button that opens its page, and nowhere else. */
	button?: { logo: string; className: string };
	/** What comes on its pages after choosing the account. */
	pages?: (services: string) => string[];
	/** Why a service is missing after the sign-in. */
	missing?: string;
	/** When it ends a sign-in that has mail in it. */
	ended?: string;
	/** Where a person takes Remit off its list of apps. */
	appsUrl?: string;
}

const LOOKS: Record<string, ProviderLook> = {
	google: {
		mailName: "Gmail and Google Calendar.",
		button: {
			logo: new URL("./google-g.png", import.meta.url).href,
			// https://developers.google.com/identity/branding-guidelines
			className:
				"border-[#747775] bg-white text-[#1f1f1f] hover:bg-[#f2f2f2] hover:text-[#1f1f1f] dark:border-[#8e918f] dark:bg-[#131314] dark:text-[#e3e3e3] dark:hover:bg-[#2a2a2c] dark:hover:text-[#e3e3e3]",
		},
		pages: (services) => [
			`If Google says that it hasn't verified this app, go on only if you know who runs this Remit. Press "Advanced", then "Go to … (unsafe)".`,
			`Tick every box, or Remit can't show your ${services}.`,
		],
		missing: "A box had no tick.",
		ended: "This happens after a new Google password.",
		appsUrl: "https://myaccount.google.com/connections",
	},
	microsoft: {
		mailName: "Outlook.com and Microsoft 365.",
		notes: { Calendar: "Remit doesn't show Microsoft events yet." },
	},
};

export const lookOf = (key: string): ProviderLook => LOOKS[key] ?? {};

/** "mail", "calendar" or "mail and calendar". */
export const servicesText = (services: AccountService[]): string =>
	services.map((service) => service.toLowerCase()).join(" and ");

/** What a person meets at the provider's page, in order. */
export const pagesOf = (
	provider: SignInProvider,
	services: AccountService[],
	email?: string,
): string[] => {
	const shown = servicesText(services);
	return [
		email ? `Choose ${email}.` : "Choose your account.",
		...(lookOf(provider.key).pages?.(shown) ?? [
			`Allow what Remit asks for, or it can't show your ${shown}.`,
		]),
	];
};

/** The account as a choice: a provider without mail is only a calendar. */
export const accountKindOf = (
	provider: SignInProvider,
): { name: string; description: string } => {
	const mail = provider.services.includes("Mail");
	const mailName = mail ? lookOf(provider.key).mailName : undefined;
	return {
		name: mail ? provider.name : `${provider.name} Calendar`,
		description: `${mailName ? `${mailName} ` : ""}You sign in with ${provider.name}.`,
	};
};
