import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { expect, screen, userEvent, waitFor, within } from "storybook/test";
import { NoticePlaces } from "./notice-place.js";
import { PageBanner, type PageBannerEntry } from "./page-banner.js";
import { SidePanel } from "./side-panel.js";
import { Button } from "./ui/button.js";
import { Input } from "./ui/input.js";

/**
 * The page-wide banner (#55), over the top of the page on a desktop and at the
 * foot of it on a phone, so the page keeps its place. It names its own severity out loud rather than leaving colour to carry
 * the meaning.
 *
 * Every error banner carries a prefilled report link, so reporting a failure
 * the user cannot act on is one click instead of a form they have to
 * assemble. The hrefs below stand in for the real report URL, which the app
 * builds from build-time constants Storybook has no `define` for.
 */
function Page({ entries: initial }: { entries: PageBannerEntry[] }) {
	const [entries, setEntries] = useState(initial);
	return (
		<div className="flex h-dvh flex-col bg-background">
			<PageBanner
				entries={entries}
				onDismiss={(id) =>
					setEntries((current) => current.filter((entry) => entry.id !== id))
				}
			/>
			<main className="min-h-0 flex-1 border-t border-border p-4 text-sm text-muted-foreground">
				The page keeps its place under the banner.
			</main>
		</div>
	);
}

const banner = (
	entry: Omit<PageBannerEntry, "id">,
): { entries: PageBannerEntry[] } => ({
	entries: [{ id: entry.title, ...entry }],
});

const meta: Meta<typeof Page> = {
	title: "Design System/Feedback/PageBanner",
	component: Page,
	parameters: { layout: "fullscreen" },
};
export default meta;

type Story = StoryObj<typeof Page>;

const REPORT_URL =
	"https://github.com/remit-mail/reader/issues/new?title=Spellcheck+stopped";

/** A mutation that failed, with the reason underneath and a way out. */
export const Failed: Story = {
	name: "Error",
	args: banner({
		severity: "error",
		title: "Couldn't move message",
		detail: "Connection reset by peer",
		reportHref: REPORT_URL,
	}),
};

/** Nothing more to say than the title — the report link still stands. */
export const NoDetail: Story = {
	args: banner({
		severity: "error",
		title: "Couldn't move message",
		reportHref: REPORT_URL,
	}),
};

/**
 * Report spam failing because the account has nowhere to file it. The reason
 * names the folder and the fix, so this one is actionable without the report
 * link — which is offered anyway, because the user should not have to decide.
 */
export const NoJunkFolder: Story = {
	args: banner({
		severity: "error",
		title: "Couldn't report this message as spam",
		detail:
			"This account has no Junk folder. Create one named Junk or Spam in your mail provider, then report this message again.",
		reportHref: REPORT_URL,
	}),
};

/**
 * Report spam failing on a message under the spam warning banner, which stays
 * in place.
 */
export const ReportSpamFailed: Story = {
	args: banner({
		severity: "error",
		title: "Couldn't report this message as spam",
		detail: "The mail server did not answer.",
		reportHref: REPORT_URL,
	}),
};

/**
 * A Check again on one message that failed with a retryable code. The banner
 * still says what failed; Try again re-runs the check and dismisses it.
 */
export const CheckAgainRetryable: Story = {
	args: banner({
		severity: "error",
		title: "Couldn't check this message again",
		detail:
			"Quarterly report: a move is still settling. Remit will retry it once the move lands.",
		reportHref: REPORT_URL,
		onRetry: () => undefined,
	}),
};

/** Something degraded rather than broke. */
export const Warning: Story = {
	args: banner({
		severity: "warning",
		title: "Draft saved locally",
		detail: "The server did not answer, so this draft has not been uploaded.",
	}),
};

/**
 * The spellchecker stopping (#707): the writer cannot fix this one, so the
 * banner says what stopped, what is happening instead, and offers the report
 * already filled in.
 */
export const WithActionLink: Story = {
	args: banner({
		severity: "warning",
		title: "Spellcheck stopped",
		detail:
			"Spellcheck for en is off: the checker could not start. Your browser is checking this message instead. Failed to fetch dynamically imported module.",
		action: { kind: "link", label: "Report this", href: REPORT_URL },
	}),
};

/**
 * A delete refused because the message is still being moved on the mail server
 * (#845). Transient: the same press works once the move confirms, so the copy
 * says so rather than sending the user off to report a bug.
 */
export const PlacementInFlight: Story = {
	args: banner({
		severity: "warning",
		title: "Couldn't delete this message yet",
		detail:
			"It is still being moved on the mail server. Try again in a moment.",
	}),
};

/**
 * The same refusal after the move gave up without confirming. Waiting will
 * never clear this one, so the remedy is a resync instead.
 */
export const PlacementUnverified: Story = {
	args: banner({
		severity: "warning",
		title: "Couldn't delete 4 messages yet",
		detail:
			"An earlier move never finished, so where this message sits is unknown. Sync the folder, then delete it again.",
	}),
};

/** The action link on the dark theme. */
export const WithActionLinkDark: Story = {
	name: "With Action Link (dark)",
	parameters: { theme: "dark" },
	args: WithActionLink.args,
};

/** Banners never stack. The error shows before the newer warning. */
export const Several: Story = {
	args: {
		entries: [
			{
				id: "a",
				severity: "error",
				title: "Couldn't move message",
				detail: "Connection reset by peer",
				reportHref: REPORT_URL,
			},
			{
				id: "b",
				severity: "warning",
				title: "Draft saved locally",
				detail: "The server did not answer, so this draft is not uploaded.",
			},
		],
	},
};

export const DismissShowsTheNext: Story = {
	...Several,
	tags: ["!dev"],
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		await expect(canvas.getByText("1 more after this one")).toBeVisible();
		await expect(canvas.getByText("Couldn't move message")).toBeVisible();
		await userEvent.click(canvas.getByRole("button", { name: "Dismiss" }));
		await expect(canvas.getByText("Draft saved locally")).toBeVisible();
	},
};

/** On a phone the cross and Try again are 44px, and one line keeps the cross inside. */
export const OnThePhone: Story = {
	globals: { viewport: { value: "mobile", isRotated: false } },
	args: banner({
		severity: "error",
		title: "Couldn't delete 230 messages",
		detail: "The mail server did not answer.",
		onRetry: () => undefined,
	}),
};

export const OneLineOnThePhone: Story = {
	globals: { viewport: { value: "mobile", isRotated: false } },
	args: banner({ severity: "warning", title: "Draft saved locally" }),
};

/** A reason that names many emails scrolls, and the way out stays on the screen. */
export const LongReason: Story = {
	globals: { viewport: { value: "mobile", isRotated: false } },
	args: banner({
		severity: "error",
		title: "Couldn't check 120 of 120 messages again",
		detail: Array.from(
			{ length: 120 },
			(_, index) => `Quarterly report ${index + 1}`,
		).join(", "),
		reportHref: REPORT_URL,
		onRetry: () => undefined,
	}),
	play: async ({ canvasElement }) => {
		const retry = within(canvasElement).getByRole("button", {
			name: "Try again",
		});
		await expect(retry.getBoundingClientRect().bottom).toBeLessThan(
			window.innerHeight,
		);
		await expect(
			screen.getByLabelText("Notifications").getBoundingClientRect().height,
		).toBeLessThan(window.innerHeight / 2);
	},
};

const panel = (phone: "page" | "sheet", rows = 1): Story => ({
	globals: { viewport: { value: "mobile", isRotated: false } },
	args: banner({
		severity: "error",
		title: "Couldn't save calendar",
		detail: "The calendar server did not answer.",
	}),
	render: (args) => (
		<NoticePlaces>
			<Page {...args} />
			<SidePanel
				open
				onClose={() => undefined}
				title="Edit calendar"
				phone={phone}
				footer={<Button>Save</Button>}
			>
				{Array.from({ length: rows }, (_, row) => `Name ${row + 1}`).map(
					(name) => (
						<Input key={name} aria-label={name} placeholder={name} />
					),
				)}
			</SidePanel>
		</NoticePlaces>
	),
	play: async () => {
		// By role, so it is inside what a screen reader reaches.
		const notice = await screen.findByRole("region", { name: "Notifications" });
		const save = screen.getByRole("button", { name: "Save" });
		const close = screen.getByRole("button", { name: "Close" });
		await waitFor(async () => {
			const { top, bottom } = notice.getBoundingClientRect();
			await expect(bottom).toBeLessThanOrEqual(
				(phone === "page" ? save : close).getBoundingClientRect().top,
			);
			await expect(top).toBeGreaterThanOrEqual(0);
		});
	},
});

/** A panel that fills the phone holds the notice right above its buttons. */
export const InAPanelOnThePhone = panel("page");

/** Over the dimmed page, right above the sheet. */
export const AboveASheetOnThePhone = panel("sheet");

/** A sheet that would fill the screen leaves room for the whole notice. */
export const AboveATallSheetOnThePhone: Story = {
	...panel("sheet", 30),
	play: async () => {
		const notice = await screen.findByRole("region", { name: "Notifications" });
		// Heights, because the sheet is still on its way up.
		await expect(
			notice.offsetHeight + screen.getByRole("dialog").offsetHeight,
		).toBeLessThanOrEqual(window.innerHeight);
	},
};
