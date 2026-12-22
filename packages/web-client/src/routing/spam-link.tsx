import { cn, type SpamVerdictLinkProps } from "@remit/ui";
import { inlineLink, NavLink } from "./nav-link";

/** The Spam check section's links, as router navigations. */
export function SpamVerdictLink({
	target,
	className,
	children,
}: SpamVerdictLinkProps) {
	if (target.kind === "SpamSettings") {
		return (
			<NavLink to="/settings/spam" className={cn(inlineLink, className)}>
				{children}
			</NavLink>
		);
	}
	if (target.kind === "NeverInSpamSenders") {
		return (
			<NavLink
				to="/settings/senders"
				search={{ group: "neverSpam" }}
				className={cn(inlineLink, className)}
			>
				{children}
			</NavLink>
		);
	}
	return (
		<NavLink
			to="/settings/filters"
			search={{ filterId: target.filterId }}
			className={cn(inlineLink, className)}
		>
			{children}
		</NavLink>
	);
}
