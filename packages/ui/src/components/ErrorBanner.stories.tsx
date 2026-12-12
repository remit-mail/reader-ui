import type { Meta, StoryObj } from "@storybook/react-vite";
import { ErrorBanner } from "./ErrorBanner";

/**
 * The soft, dismissible notification (#55). It sits over the toolbar and the
 * message list, so it is opaque and it names its own severity out loud rather
 * than leaving colour to carry the meaning.
 *
 * Every error banner carries a prefilled report link, so reporting a failure
 * the user cannot act on is one click instead of a form they have to
 * assemble. The hrefs below stand in for the real report URL, which the app
 * builds from build-time constants Storybook has no `define` for.
 */
const meta: Meta<typeof ErrorBanner> = {
	title: "Playground/Shipped/Mail/ErrorBanner",
	component: ErrorBanner,
	parameters: { layout: "padded" },
	args: {
		id: "banner-1",
		onDismiss: () => undefined,
	},
};
export default meta;

type Story = StoryObj<typeof ErrorBanner>;

const REPORT_URL =
	"https://github.com/remit-mail/reader/issues/new?title=Spellcheck+stopped";

/**
 * Report spam failing because the account has nowhere to file it. The reason
 * names the folder and the fix, so this one is actionable without the report
 * link — which is offered anyway, because the user should not have to decide.
 */
export const NoJunkFolder: Story = {
	args: {
		severity: "error",
		title: "Couldn't report this message as spam",
		detail:
			"This account has no Junk folder. Create one named Junk or Spam in your mail provider, then report this message again.",
		action: { kind: "link", label: "Report an issue", href: REPORT_URL },
	},
};

/**
 * Report spam failing on a message under the spam warning banner, which stays
 * in place.
 */
export const ReportSpamFailed: Story = {
	args: {
		severity: "error",
		title: "Couldn't report this message as spam",
		detail: "The mail server did not answer.",
		action: { kind: "link", label: "Report an issue", href: REPORT_URL },
	},
};

/**
 * A Check again on one message that failed with a retryable code. The banner
 * still says what failed; Try again re-runs the check and dismisses it.
 */
export const CheckAgainRetryable: Story = {
	args: {
		severity: "error",
		title: "Couldn't check this message again",
		detail:
			"Quarterly report: a move is still settling. Remit will retry it once the move lands.",
		action: { kind: "link", label: "Report an issue", href: REPORT_URL },
		onRetry: () => undefined,
	},
};

/**
 * A delete refused because the message is still being moved on the mail server
 * (#845). Transient: the same press works once the move confirms, so the copy
 * says so rather than sending the user off to report a bug.
 */
export const PlacementInFlight: Story = {
	args: {
		severity: "warning",
		title: "Couldn't delete this message yet",
		detail:
			"It is still being moved on the mail server. Try again in a moment.",
		action: { kind: "link", label: "Report an issue", href: REPORT_URL },
	},
};

/**
 * The same refusal after the move gave up without confirming. Waiting will
 * never clear this one, so the remedy is a resync instead.
 */
export const PlacementUnverified: Story = {
	args: {
		severity: "warning",
		title: "Couldn't delete 4 messages yet",
		detail:
			"An earlier move never finished, so where this message sits is unknown. Sync the folder, then delete it again.",
		action: { kind: "link", label: "Report an issue", href: REPORT_URL },
	},
};

export const Undo: Story = {
	args: {
		severity: "info",
		title: "Moved to Trash",
		action: { kind: "button", label: "Undo", onClick: () => undefined },
	},
};
