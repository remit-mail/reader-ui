import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { expect, screen, userEvent, waitFor } from "storybook/test";
import { ConfirmPrompt } from "./confirm-prompt.js";
import { SidePanel } from "./side-panel.js";
import { Button } from "./ui/button.js";
import { Input } from "./ui/input.js";

const meta: Meta<typeof SidePanel> = {
	title: "Overlays/Side panel",
	component: SidePanel,
	parameters: { layout: "fullscreen" },
};
export default meta;

type Story = StoryObj<typeof SidePanel>;

const phone = { globals: { viewport: { value: "mobile" } } } as const;

function Demo({
	initialOpen = true,
	sheet,
	asksInside,
}: {
	initialOpen?: boolean;
	sheet?: boolean;
	/** The question is part of the panel, as the spelling corrections are of compose. */
	asksInside?: boolean;
}) {
	const [open, setOpen] = useState(initialOpen);
	const [asking, setAsking] = useState(false);
	const question = (
		<ConfirmPrompt
			isOpen={asking}
			title="Discard your changes?"
			confirmLabel="Discard changes"
			destructive
			onConfirm={() => {
				setAsking(false);
				setOpen(false);
			}}
			onCancel={() => setAsking(false)}
		/>
	);
	return (
		<div className="h-dvh p-6">
			<Button variant="secondary" onClick={() => setOpen(true)}>
				Edit calendar
			</Button>
			<SidePanel
				open={open}
				onClose={() => setOpen(false)}
				title="Edit calendar"
				description="The name and colour show wherever the calendar does."
				phone={sheet ? "sheet" : "page"}
				footer={
					<>
						<Button onClick={() => setOpen(false)}>Save</Button>
						<Button variant="ghost" onClick={() => setAsking(true)}>
							Discard
						</Button>
					</>
				}
			>
				<Input aria-label="Name" placeholder="Name" />
				{asksInside && question}
			</SidePanel>
			{!asksInside && question}
		</div>
	);
}

export const Default: Story = { render: () => <Demo /> };
export const Phone: Story = { ...phone, ...Default };

/** On a phone a brief panel is a sheet. Close gives the focus back to its opener. */
export const PhoneSheet: Story = {
	...phone,
	render: () => <Demo sheet initialOpen={false} />,
	play: async () => {
		const opener = screen.getByRole("button", { name: "Edit calendar" });
		await userEvent.click(opener);
		const sheet = await screen.findByRole("dialog", { name: "Edit calendar" });
		await waitFor(() => expect(sheet).toHaveFocus());
		await userEvent.click(screen.getByRole("button", { name: "Close" }));
		await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
		await waitFor(() => expect(opener).toHaveFocus());
		await userEvent.click(opener);
		await screen.findByRole("dialog", { name: "Edit calendar" });
	},
};

/** Tab stays in the panel at both ends, because the page behind it waits. */
export const TrapsTabAtBothEdges: Story = {
	render: () => <Demo />,
	play: async () => {
		const field = await screen.findByLabelText("Name");
		await waitFor(() => expect(field).toHaveFocus());
		await userEvent.tab();
		await userEvent.tab();
		await expect(screen.getByRole("button", { name: "Discard" })).toHaveFocus();
		const dialog = screen.getByRole("dialog");
		for (let press = 0; press < 4; press++) {
			await userEvent.tab();
			await waitFor(() =>
				expect(dialog).toContainElement(document.activeElement as HTMLElement),
			);
		}
	},
};

/** Escape closes the panel and gives the focus back to what opened it. */
export const EscapeReturnsFocus: Story = {
	render: () => <Demo initialOpen={false} />,
	play: async () => {
		const opener = screen.getByRole("button", { name: "Edit calendar" });
		await userEvent.click(opener);
		const field = await screen.findByLabelText("Name");
		await waitFor(() => expect(field).toHaveFocus());
		await userEvent.keyboard("{Escape}");
		await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
		await waitFor(() => expect(opener).toHaveFocus());
	},
};

/** A question over a panel takes the keys, then hands them back. */
export const AsksOverThePanel: Story = {
	render: () => <Demo />,
	play: async () => {
		const discard = await screen.findByRole("button", { name: "Discard" });
		await userEvent.click(discard);
		const cancel = await screen.findByRole("button", { name: "Cancel" });
		await waitFor(() => expect(cancel).toHaveFocus());
		await userEvent.keyboard("{Escape}");
		await waitFor(() =>
			expect(
				screen.queryByRole("dialog", { name: "Discard your changes?" }),
			).toBeNull(),
		);
		await expect(
			screen.getByRole("dialog", { name: "Edit calendar" }),
		).toBeVisible();
		await waitFor(() => expect(discard).toHaveFocus());
	},
};
export const AsksOverThePanelPhone: Story = { ...phone, ...AsksOverThePanel };

/** A sheet opened from inside a panel covers it too: a tap beside it only closes the sheet. */
export const AsksInsideThePanelPhone: Story = {
	...phone,
	render: () => <Demo asksInside />,
	play: async () => {
		await userEvent.click(
			await screen.findByRole("button", { name: "Discard" }),
		);
		const question = () =>
			screen.queryByRole("dialog", { name: "Discard your changes?" });
		await waitFor(() => expect(question()).toBeVisible());
		const field = screen.getByLabelText("Name").getBoundingClientRect();
		const hit = document.elementFromPoint(field.x + 20, field.y + 10);
		await expect(hit).toHaveAttribute("role", "presentation");
		await userEvent.click(hit as Element);
		await waitFor(() => expect(question()).toBeNull());
		await expect(
			screen.getByRole("dialog", { name: "Edit calendar" }),
		).toBeVisible();
	},
};
