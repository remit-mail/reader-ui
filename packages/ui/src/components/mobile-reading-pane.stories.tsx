import type { Meta, StoryObj } from "@storybook/react";
import { useState } from "react";
import { expect, waitFor, within } from "storybook/test";
import { IsolatedEmailFrame } from "./isolated-email-frame.js";
import { MobileReadingPane } from "./mobile-reading-pane.js";

const subjects = ["First message", "Second message", "Third message"];

const meta: Meta<typeof MobileReadingPane> = {
	title: "Design System/Primitives/MobileReadingPane",
	component: MobileReadingPane,
	parameters: { layout: "fullscreen" },
};
export default meta;

type Story = StoryObj<typeof MobileReadingPane>;

const SwipeBetweenMessages = () => {
	const [index, setIndex] = useState(1);
	return (
		<div className="h-96 max-w-md">
			<MobileReadingPane
				thread={{ subject: subjects[index] ?? "", messages: [] }}
				onBack={() => undefined}
				onSwipeNext={
					index < subjects.length - 1 ? () => setIndex(index + 1) : undefined
				}
				onSwipePrevious={index > 0 ? () => setIndex(index - 1) : undefined}
			>
				<IsolatedEmailFrame html="<p>Swipe the mail left or right.</p>" />
			</MobileReadingPane>
		</div>
	);
};

/** On the mail itself, whose frame keeps the finger from the pane around it. */
const swipe = (mail: HTMLElement, fromX: number, toX: number) => {
	const touch = (type: string, x: number) =>
		mail.dispatchEvent(
			new PointerEvent(type, {
				bubbles: true,
				buttons: type === "pointerup" ? 0 : 1,
				pointerType: "touch",
				pointerId: 1,
				clientX: x,
				clientY: 10,
			}),
		);
	touch("pointerdown", fromX);
	touch("pointermove", (fromX + toX) / 2);
	touch("pointermove", toX);
	touch("pointerup", toX);
};

export const SwipeToOpenNextAndPrevious: Story = {
	name: "Swipe to open next and previous (interactive)",
	render: () => <SwipeBetweenMessages />,
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		const frame = await canvas.findByTitle<HTMLIFrameElement>("Email content");
		// The frame starts on an empty document, which the mail then replaces.
		const mail = await waitFor(() => {
			const body = frame.contentDocument?.body;
			if (!body?.textContent || !body.style.touchAction)
				throw new Error("the mail did not load");
			return body;
		});
		await expect(canvas.getByRole("heading")).toHaveTextContent(
			"Second message",
		);

		swipe(mail, 300, 100);
		await waitFor(() =>
			expect(canvas.getByRole("heading")).toHaveTextContent("Third message"),
		);

		swipe(mail, 100, 300);
		await waitFor(() =>
			expect(canvas.getByRole("heading")).toHaveTextContent("Second message"),
		);
		swipe(mail, 100, 300);
		await waitFor(() =>
			expect(canvas.getByRole("heading")).toHaveTextContent("First message"),
		);
	},
};
