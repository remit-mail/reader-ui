import type { Meta, StoryObj } from "@storybook/react";
import { useState } from "react";
import { expect, screen, userEvent, waitFor, within } from "storybook/test";
import { Inbox, Palette, Tag } from "../icons.js";
import { SegmentedControl } from "./segmented-control.js";
import { SenderGroupSwitch } from "./sender-group-switch.js";
import { SettingsLayout } from "./settings-screen.js";

const meta: Meta = {
	title: "Layout/Settings layout",
};
export default meta;

type Story = StoryObj;

const CATEGORIES = [
	{ id: "accounts", label: "Accounts", icon: <Inbox className="size-4" /> },
	{ id: "labels", label: "Labels", icon: <Tag className="size-4" /> },
	{
		id: "appearance",
		label: "Appearance",
		icon: <Palette className="size-4" />,
	},
];

export const Layout: Story = {
	parameters: { layout: "fullscreen" },
	globals: { viewport: { value: "desktop" } },
	render: () => {
		const [active, setActive] = useState("accounts");
		const title = CATEGORIES.find(({ id }) => id === active)?.label ?? "";
		return (
			<SettingsLayout
				items={CATEGORIES}
				activeId={active}
				title={title}
				description="What this category sets."
				help="Longer help stays closed until someone asks for it."
				onSelect={setActive}
				onBackToMail={() => undefined}
			>
				<p className="text-sm">The settings of {title}.</p>
			</SettingsLayout>
		);
	},
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		await userEvent.click(canvas.getByRole("button", { name: "Labels" }));
		await expect(canvas.getByRole("heading", { level: 1 })).toHaveTextContent(
			"Labels",
		);
		const about = canvas.getByRole("button", { name: "About Labels" });
		await userEvent.click(about);
		await screen.findByRole("dialog", { name: "About Labels" });
		await userEvent.keyboard("{Escape}");
		await waitFor(() => expect(about).toHaveFocus());
		await expect(screen.queryByRole("dialog")).toBeNull();
	},
};

export const LayoutPhone: Story = {
	...Layout,
	globals: { viewport: { value: "mobile" } },
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		await userEvent.click(
			canvas.getByRole("button", { name: "Open settings menu" }),
		);
		const menu = within(await screen.findByRole("dialog"));
		await userEvent.click(menu.getByRole("button", { name: "Appearance" }));
		await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
		await expect(canvas.getByRole("heading", { level: 1 })).toHaveTextContent(
			"Appearance",
		);
	},
};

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
