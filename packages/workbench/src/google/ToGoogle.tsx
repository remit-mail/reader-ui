import { Button } from "@remit/ui";
import { type Service, TOUCH } from "./family";

/**
 * What comes at Google, said before every way there. The second step starts
 * with "If", so it also holds for a verified app.
 */
export function AtGoogle({
	account,
	services = ["Calendar"],
}: {
	/** The address to choose, when Remit knows it. */
	account?: string;
	services?: Service[];
}) {
	const shown = services.map((service) => service.toLowerCase()).join(" and ");
	return (
		<div className="text-sm text-foreground">
			<p>At Google:</p>
			<ol className="mt-1 list-outside list-decimal space-y-1 pl-5">
				<li className="wrap-anywhere">
					{account ? `Choose ${account}.` : "Choose your account."}
				</li>
				<li>
					If Google says that it hasn't verified this app, go on only if you
					know who runs this Remit. Press "Advanced", then "Go to … (unsafe)".
				</li>
				<li>Tick every box, or Remit can't show your {shown}.</li>
			</ol>
		</div>
	);
}

const LOGO = new URL("./google-g.png", import.meta.url).href;

/**
 * The button that opens Google's page, and the only one with the logo. The
 * colours are Google's: https://developers.google.com/identity/branding-guidelines
 */
export const GoogleButton = ({ onClick }: { onClick?: () => void }) => (
	<Button
		variant="outline"
		className={`${TOUCH} border-[#747775] bg-white text-[#1f1f1f] hover:bg-[#f2f2f2] hover:text-[#1f1f1f] dark:border-[#8e918f] dark:bg-[#131314] dark:text-[#e3e3e3] dark:hover:bg-[#2a2a2c] dark:hover:text-[#e3e3e3]`}
		onClick={onClick}
	>
		<img src={LOGO} alt="" className="size-5" />
		Sign in with Google
	</Button>
);
