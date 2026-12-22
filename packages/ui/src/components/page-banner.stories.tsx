import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { expect, userEvent, within } from "storybook/test";
import { PageBanner, type PageBannerEntry } from "./page-banner.js";

/**
 * The page-wide banner (#55), at the top of the page and in its flow, so it
 * pushes the page down instead of covering it. It names its own severity out
 * loud rather than leaving colour to carry the meaning.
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
				The page starts under the banner.
			</main>
		</div>
	);
}

const banner = (
	entry: Omit<PageBannerEntry, "id" | "createdAt">,
): { entries: PageBannerEntry[] } => ({
	entries: [{ id: entry.title, createdAt: 0, ...entry }],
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
		action: { kind: "link", label: "Report an issue", href: REPORT_URL },
	}),
};

/** Nothing more to say than the title — the report link still stands. */
export const NoDetail: Story = {
	args: banner({
		severity: "error",
		title: "Couldn't move message",
		action: { kind: "link", label: "Report an issue", href: REPORT_URL },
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
		action: { kind: "link", label: "Report an issue", href: REPORT_URL },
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
		action: { kind: "link", label: "Report an issue", href: REPORT_URL },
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
		action: { kind: "link", label: "Report an issue", href: REPORT_URL },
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

/** A statement of fact, not a problem. */
export const Info: Story = {
	args: banner({
		severity: "info",
		title: "Sync finished",
		detail: "1,204 messages are up to date.",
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
		action: { kind: "link", label: "Report an issue", href: REPORT_URL },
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
		action: { kind: "link", label: "Report an issue", href: REPORT_URL },
	}),
};

/** The action link on the dark theme. */
export const WithActionLinkDark: Story = {
	name: "With Action Link (dark)",
	parameters: { theme: "dark" },
	args: WithActionLink.args,
};

export const Undo: Story = {
	args: banner({
		severity: "info",
		title: "Moved to Trash",
		action: { kind: "button", label: "Undo", onClick: () => undefined },
	}),
};

/** Banners never stack: the newest shows, and dismissing it shows the next. */
export const Several: Story = {
	args: {
		entries: [
			{
				id: "a",
				severity: "error",
				title: "Couldn't move message",
				detail: "Connection reset by peer",
				action: { kind: "link", label: "Report an issue", href: REPORT_URL },
				createdAt: 0,
			},
			{
				id: "b",
				severity: "warning",
				title: "Draft saved locally",
				detail: "The server did not answer, so this draft is not uploaded.",
				createdAt: 1,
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
		await userEvent.click(
			canvas.getByRole("button", { name: "Dismiss warning" }),
		);
		await expect(canvas.getByText("Couldn't move message")).toBeVisible();
	},
};
