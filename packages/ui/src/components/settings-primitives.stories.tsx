import type { Meta, StoryObj } from "@storybook/react";
import { useState } from "react";
import { DangerZoneSection } from "./danger-zone-section.js";
import { SenderGroupSwitch } from "./sender-group-switch.js";
import { Button } from "./ui/button.js";

const meta: Meta = {
	title: "Layout/Settings layout",
};
export default meta;

type Story = StoryObj;

export const SenderGroupSwitchRail: Story = {
	render: () => {
		const [active, setActive] = useState("vip");
		return (
			<div className="flex h-96 p-8">
				<SenderGroupSwitch
					active={active}
					onSelect={setActive}
					options={[
						{ id: "vip", label: "VIPs", count: 12 },
						{ id: "muted", label: "Muted", count: null },
						{ id: "blocked", label: "Blocked", count: null },
					]}
				/>
			</div>
		);
	},
};

export const DangerZone: Story = {
	render: () => (
		<div className="max-w-2xl p-8">
			<DangerZoneSection
				title="Delete your Remit account"
				description="Disconnects every account and erases Remit's copy of your mail, insights and preferences. Your mail at the providers is untouched."
				action={
					<Button variant="destructive" size="sm">
						Delete your Remit account
					</Button>
				}
			/>
		</div>
	),
};
