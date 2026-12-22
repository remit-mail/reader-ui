import type { Meta, StoryObj } from "@storybook/react";
import { useState } from "react";
import { SenderGroupSwitch } from "./sender-group-switch.js";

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
