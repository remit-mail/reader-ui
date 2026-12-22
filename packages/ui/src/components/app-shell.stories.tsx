import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { expect, userEvent, within } from "storybook/test";
import { Archive, Inbox, Settings, Star } from "../icons.js";
import { AppShell, AppSidebar, SidebarItem } from "./app-shell.js";
import type { AppId } from "./app-tab-bar.js";
import { Input } from "./ui/input.js";

const PLACES = [
	{ label: "Inbox", Icon: Inbox },
	{ label: "Starred", Icon: Star },
	{ label: "Archive", Icon: Archive },
];

const Demo = () => {
	const [active, setActive] = useState<AppId>("mail");
	return (
		<div className="h-dvh">
			<AppShell
				sidebar={
					<AppSidebar
						items={[
							{ id: "mail", label: "Mail", href: "#mail" },
							{ id: "calendar", label: "Calendar", href: "#calendar" },
						]}
						active={active}
						onNavigate={setActive}
						places={PLACES.map(({ label, Icon }) => (
							<SidebarItem
								key={label}
								icon={<Icon aria-hidden="true" />}
								label={label}
								render={<button type="button" />}
							/>
						))}
						footer={
							<SidebarItem
								icon={<Settings aria-hidden="true" />}
								label="Settings"
								render={<a href="#settings" />}
							/>
						}
					/>
				}
				topBar={
					<Input
						type="search"
						aria-label="Search"
						placeholder="Search"
						className="max-w-md"
					/>
				}
			>
				<div className="h-full rounded-tl-xl bg-card p-6">The page.</div>
			</AppShell>
		</div>
	);
};

const meta = {
	title: "Layout/App shell",
	component: AppShell,
	parameters: { layout: "fullscreen" },
	beforeEach: () => {
		localStorage.setItem("fabric-sidebar", "open");
		return () => {
			localStorage.removeItem("fabric-sidebar");
			localStorage.removeItem("fabric-sidebar-width");
		};
	},
	render: () => <Demo />,
} satisfies Meta<typeof AppShell>;
export default meta;

type Story = Omit<StoryObj<typeof meta>, "args">;

const sidebarOf = (canvasElement: HTMLElement) =>
	within(canvasElement).getByRole("complementary", { name: "Sidebar" });

export const Open: Story = {};

export const Folded: Story = {
	play: async ({ canvasElement }) => {
		const sidebar = within(sidebarOf(canvasElement));
		await userEvent.click(
			sidebar.getByRole("button", { name: "Collapse the sidebar" }),
		);
		await expect(sidebarOf(canvasElement).offsetWidth).toBe(68);
		await expect(sidebar.getByRole("link", { name: "Calendar" })).toBeVisible();
		await expect(localStorage.getItem("fabric-sidebar")).toBe("collapsed");
	},
};

export const ResizedByKeyboard: Story = {
	play: async ({ canvasElement }) => {
		const handle = within(canvasElement).getByRole("separator", {
			name: "Resize the sidebar",
		});
		handle.focus();
		await userEvent.keyboard("{ArrowRight}");
		await expect(sidebarOf(canvasElement).offsetWidth).toBe(264);
		await expect(localStorage.getItem("fabric-sidebar-width")).toBe("264");
	},
};
