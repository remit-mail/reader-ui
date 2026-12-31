import { PhoneBar, PhoneDrawer } from "@remit/ui";
import { CalendarDays, Folder, Search, SquarePen } from "@remit/ui/icons";
import { useState } from "react";
import { NAV_ACCOUNTS } from "./made-up";
import { nothing } from "./PhoneScreen";

/** The bar of a mail list, as it is today. */
export function MainBar() {
	const [open, setOpen] = useState(false);
	return (
		<PhoneBar
			label="Main"
			tabs={[
				{ label: "Mail", icon: Folder, current: true, opens: true },
				{ label: "Calendar", icon: CalendarDays, onClick: nothing },
				{ label: "Search", icon: Search, onClick: nothing },
			]}
			action={{ label: "New message", icon: SquarePen, onClick: nothing }}
			drawer={{
				title: "Folders",
				open,
				onOpenChange: setOpen,
				children: (
					<PhoneDrawer
						accounts={NAV_ACCOUNTS}
						labels={[]}
						selectedNavId="inbox"
						onSelectNav={() => setOpen(false)}
					/>
				),
			}}
		/>
	);
}
