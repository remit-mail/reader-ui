import type { AppId, AppSwitchItem } from "@remit/ui";
import { useLocation, useNavigate, useRouter } from "@tanstack/react-router";
import { useCallback, useMemo } from "react";

export interface AppSwitch {
	items: AppSwitchItem[];
	active: AppId;
	switchTo: (id: AppId) => void;
}

const appOfPath = (pathname: string): AppId =>
	pathname.startsWith("/calendar") ? "calendar" : "mail";

/** Mail and calendar as two destinations. */
export function useAppSwitch(): AppSwitch {
	const navigate = useNavigate();
	const router = useRouter();
	const pathname = useLocation({ select: (location) => location.pathname });
	const active = appOfPath(pathname);

	const items = useMemo<AppSwitchItem[]>(
		() => [
			{
				id: "mail",
				label: "Mail",
				href: router.buildLocation({ to: "/mail" }).href,
			},
			{
				id: "calendar",
				label: "Calendar",
				href: router.buildLocation({ to: "/calendar" }).href,
			},
		],
		[router],
	);

	const switchTo = useCallback(
		(id: AppId) => {
			navigate({ to: id === "calendar" ? "/calendar" : "/mail" });
		},
		[navigate],
	);

	return { items, active, switchTo };
}
