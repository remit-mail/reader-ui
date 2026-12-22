import { Avatar, AvatarFallback } from "./ui/avatar.js";

function initials(name: string): string {
	const parts = name.trim().split(/\s+/).filter(Boolean);
	if (parts.length === 0) return "?";
	if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
	return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export interface SenderAvatarProps {
	name: string;
	className?: string;
}

/** A person's initials. Hidden from assistive tech, which reads the name beside it. */
export function SenderAvatar({ name, className }: SenderAvatarProps) {
	return (
		<Avatar aria-hidden className={className}>
			<AvatarFallback>{initials(name)}</AvatarFallback>
		</Avatar>
	);
}
