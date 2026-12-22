import type { RemitImapCalendarSuggestionResponse } from "@remit/api-http-client/types.gen.ts";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, userEvent, within } from "storybook/test";
import {
	billingSuggestion,
	calendars,
	STORY_WEEK,
} from "../../mocks/story-frame/calendar-story-fixtures";
import { useCalendarNavigation, useChangingSuggestionId } from "../../routing";
import { ChangeCalendarSuggestion } from "./ChangeCalendarSuggestion";
import {
	type CalendarServer,
	CalendarStory,
	json,
} from "./calendar-story-server";
import { PendingSuggestions } from "./PendingSuggestions";

const serverWith =
	(pending: RemitImapCalendarSuggestionResponse[]): CalendarServer =>
	(request) => {
		const url = new URL(request.url);
		if (url.pathname.endsWith("/calendars")) return json({ items: calendars });
		if (url.pathname.endsWith("/calendar-suggestions"))
			return json({ items: pending });
		if (url.pathname.endsWith("/accept"))
			return json({ ...pending[0], state: "Accepted" });
		return json({ items: [] });
	};

function WaitingThenEditor() {
	const { changeSuggestionFirst, closeToView } = useCalendarNavigation();
	const changing = useChangingSuggestionId();
	return (
		<div className="flex h-dvh bg-background">
			<PendingSuggestions onChangeFirst={changeSuggestionFirst} />
			<div className="min-w-0 flex-1 border-l border-border">
				{changing !== undefined && (
					<ChangeCalendarSuggestion
						suggestionId={changing}
						onClose={closeToView}
					/>
				)}
			</div>
		</div>
	);
}

function Editor({
	pending,
	openedFrom = "address",
}: {
	pending: RemitImapCalendarSuggestionResponse[];
	openedFrom?: "address" | "card";
}) {
	if (openedFrom === "card")
		return (
			<CalendarStory
				entry={STORY_WEEK}
				server={serverWith(pending)}
				pane={<WaitingThenEditor />}
			/>
		);
	return (
		<div className="h-dvh max-w-2xl border-l border-border bg-background">
			<CalendarStory
				entry={`${STORY_WEEK}/suggestion/${billingSuggestion.suggestionId}`}
				server={serverWith(pending)}
				pane={
					<ChangeCalendarSuggestion
						suggestionId={billingSuggestion.suggestionId}
						onClose={() => undefined}
					/>
				}
			/>
		</div>
	);
}

const meta: Meta<typeof Editor> = {
	title: "Playground/Shipped/Calendar/Change a suggestion first",
	component: Editor,
	parameters: { layout: "fullscreen" },
};
export default meta;

type Story = StoryObj<typeof Editor>;

export const SeededFromTheMail: Story = {
	args: { pending: [billingSuggestion] },
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		await expect(await canvas.findByLabelText("Title")).toHaveValue(
			"Billing migration kickoff",
		);
		await expect(canvas.getByLabelText("Location")).toHaveValue("Room Noord");
		await expect(canvas.getByLabelText("Date")).toHaveValue("2026-06-11");
		await expect(canvas.getByRole("button", { name: "Add" })).toBeVisible();
	},
};

export const ZoneNobodyCouldPlace: Story = {
	args: {
		pending: [
			{
				...billingSuggestion,
				dtStart: "2026-06-11T09:00:00+00:00",
				dtEnd: "2026-06-11T10:00:00+00:00",
				endsAtUtc: "2026-06-11T10:00:00Z",
				zoneCertainty: "Ambiguous",
			},
		],
	},
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		await expect(await canvas.findByLabelText("Start time")).toHaveValue(
			"09:00",
		);
		await expect(
			canvas.getByText(/named a time zone nothing could resolve/),
		).toBeVisible();
	},
};

export const NoLongerWaiting: Story = {
	args: { pending: [] },
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		await expect(
			await canvas.findByText(/no longer waiting on you/),
		).toBeVisible();
	},
};

export const SaysWhatIsMissing: Story = {
	args: { pending: [billingSuggestion] },
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		const title = await canvas.findByLabelText("Title");
		await userEvent.clear(title);
		await userEvent.click(canvas.getByRole("button", { name: "Add" }));
		await expect(await canvas.findByRole("alert")).toHaveTextContent(
			"Give the event a title",
		);
	},
};

export const OpenedFromTheWaitingCard: Story = {
	args: { pending: [billingSuggestion], openedFrom: "card" },
	globals: { viewport: { value: "desktop" } },
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		await userEvent.click(
			await canvas.findByRole("button", { name: "Change first" }),
		);
		await expect(await canvas.findByLabelText("Title")).toHaveValue(
			"Billing migration kickoff",
		);
		await expect(canvas.getByLabelText("Location")).toHaveValue("Room Noord");
		await expect(canvas.getByLabelText("Date")).toHaveValue("2026-06-11");
	},
};
