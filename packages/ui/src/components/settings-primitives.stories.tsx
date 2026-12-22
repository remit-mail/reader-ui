import type { Meta, StoryObj } from "@storybook/react";
import { useState } from "react";
import { SegmentedControl } from "./segmented-control.js";
import { SenderGroupSwitch } from "./sender-group-switch.js";

const meta: Meta = {
	title: "Layout/Settings layout",
};
export default meta;

type Story = StoryObj;

export const SegmentedControls: Story = {
	render: () => {
		const [density, setDensity] = useState("comfortable");
		const [theme, setTheme] = useState("system");
		return (
			<div className="flex flex-col gap-6 p-8">
				<SegmentedControl
					name="density"
					aria-label="Density"
					value={density}
					onChange={setDensity}
					options={[
						{ value: "comfortable", label: "Comfortable" },
						{ value: "compact", label: "Compact" },
					]}
				/>
				<SegmentedControl
					name="theme"
					aria-label="Theme"
					value={theme}
					onChange={setTheme}
					options={[
						{ value: "system", label: "System" },
						{ value: "light", label: "Light" },
						{ value: "dark", label: "Dark" },
					]}
				/>
			</div>
		);
	},
};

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
