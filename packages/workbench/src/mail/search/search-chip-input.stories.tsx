import { type SearchChip, SearchChipInput } from "@remit/ui";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { expect, userEvent, within } from "storybook/test";

const meta: Meta<typeof SearchChipInput> = {
	title: "Mail/Search",
	component: SearchChipInput,
	parameters: { layout: "padded" },
};
export default meta;

type Story = StoryObj<typeof SearchChipInput>;

/**
 * The field does not create chips — the host commits them from structured
 * intent (the view being navigated to, a filter menu, a suggestion). The "Add
 * filter" buttons below stand in for that host, so the chip lifecycle is
 * exercisable here in isolation.
 */
const Interactive = () => {
	const [chips, setChips] = useState<SearchChip[]>([SCOPE]);
	const [value, setValue] = useState("");
	const unused = OFFER.filter(
		(chip) => !chips.some((existing) => existing.id === chip.id),
	);

	return (
		<div className="flex w-full max-w-2xl flex-col gap-3">
			<SearchChipInput
				chips={chips}
				onRemoveChip={(id) => setChips((cs) => cs.filter((c) => c.id !== id))}
				value={value}
				onChange={setValue}
				onClear={() => setValue("")}
				globalFocusKey={false}
			/>
			{unused.length > 0 && (
				<div className="flex flex-wrap items-center gap-2">
					<span className="text-2xs text-fg-subtle">Add filter:</span>
					{unused.map((chip) => (
						<button
							key={chip.id}
							type="button"
							onClick={() => setChips((cs) => [...cs, chip])}
							className="rounded-full border border-line px-2 py-0.5 text-2xs text-fg-muted hover:bg-surface"
						>
							{chip.label}
						</button>
					))}
				</div>
			)}
			<p className="max-w-prose text-2xs leading-relaxed text-fg-subtle">
				One tab stop. From the text: Backspace or ArrowLeft at the very start
				moves onto the last chip, Shift+Tab steps back into the chips. On a
				chip: Backspace or Delete removes it, Left/Right walk the chips,
				ArrowRight past the last one returns to the text. After a removal focus
				lands on the chip that took its place, else the previous one, else the
				text.
			</p>
		</div>
	);
};

const SCOPE: SearchChip = { id: "in:spam", label: "in:spam", tone: "scope" };

const OFFER: SearchChip[] = [
	{ id: "from:acme", label: "from:acme" },
	{ id: "has:attachment", label: "has:attachment" },
	{ id: "is:unread", label: "is:unread" },
	{ id: "before:2026-01-01", label: "before:2026-01-01" },
];

export const ClearTypedQuery: Story = {
	render: () => <Interactive />,
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		const input = canvas.getByRole("textbox", { name: "Search mail" });
		const clear = () => canvas.queryByRole("button", { name: "Clear search" });
		await expect(clear()).not.toBeInTheDocument();
		await userEvent.type(input, "invoice");
		await expect(clear()).toBeVisible();
		await userEvent.click(canvas.getByRole("button", { name: "Clear search" }));
		await expect(input).toHaveValue("");
		await expect(clear()).not.toBeInTheDocument();
		await expect(
			canvas.getByRole("gridcell", { name: SCOPE.label }),
		).toBeVisible();
	},
};

export const ChipFocused: Story = {
	tags: ["!dev"],
	render: () => <Interactive />,
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		await userEvent.click(canvas.getByRole("textbox", { name: "Search mail" }));
		await userEvent.keyboard("{Backspace}");
		await expect(
			canvas.getByRole("gridcell", { name: SCOPE.label }),
		).toHaveFocus();
	},
};
