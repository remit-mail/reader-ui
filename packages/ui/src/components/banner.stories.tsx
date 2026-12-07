import type { Meta, StoryObj } from "@storybook/react";
import { useState } from "react";
import { expect, userEvent, within } from "storybook/test";
import { Banner } from "./banner.js";
import { ErrorBanner, type ErrorBannerEntry } from "./ErrorBanner.js";
import { ErrorBannerStack } from "./ErrorBannerStack.js";
import { FailureBanner } from "./failure-banner.js";

/**
 * Every banner on one page: the inline `Banner`, the `FailureBanner` a form
 * shows when a save fails, and the soft, dismissible `ErrorBanner` the app
 * stacks over the toolbar and the message list.
 */
const meta: Meta<typeof Banner> = {
	title: "Feedback/Banner",
	component: Banner,
	parameters: { layout: "padded" },
};
export default meta;

type Story = StoryObj<typeof Banner>;

export const Info: Story = {
	args: { tone: "info", children: "A new version is available." },
	parameters: { theme: "dark" },
};

export const Success: Story = {
	args: { tone: "success", children: "Your changes were saved." },
	parameters: { theme: "dark" },
};

export const Warning: Story = {
	args: {
		tone: "warning",
		children: (
			<>
				<strong className="font-semibold">Local dev</strong> — Cognito not
				configured. Set VITE_COGNITO_USER_POOL_ID and VITE_COGNITO_CLIENT_ID in
				.env.local to enable sign-in.
			</>
		),
	},
	parameters: { theme: "dark" },
};

export const Danger: Story = {
	args: { tone: "danger", children: "Something went wrong." },
	parameters: { theme: "dark" },
};

export const Dismissible: Story = {
	args: {
		tone: "info",
		children: "Dismiss me.",
		onDismiss: () => undefined,
	},
	parameters: { theme: "dark" },
};

export const WarningLight: Story = {
	args: {
		tone: "warning",
		children: (
			<>
				<strong className="font-semibold">Local dev</strong> — Cognito not
				configured.
			</>
		),
	},
	parameters: { theme: "light" },
};

export const SoftOauthSuccess: Story = {
	name: "Soft — OAuth success",
	args: {
		tone: "success",
		variant: "soft",
		children: "Account connected successfully.",
		onDismiss: () => undefined,
	},
};

export const SoftOauthError: Story = {
	name: "Soft — OAuth error",
	args: {
		tone: "danger",
		variant: "soft",
		children:
			"Your organisation's admin needs to approve Remit. Ask your IT admin to grant the required permissions.",
		onDismiss: () => undefined,
	},
};

export const SoftNeutral: Story = {
	name: "Soft — neutral",
	args: {
		tone: "info",
		variant: "soft",
		children: "Preferences are stored locally.",
	},
};

const REPORT_URL =
	"https://github.com/remit-mail/reader/issues/new?title=Spellcheck+stopped";

const dismiss = () => undefined;

/** A failure with a report link and nothing to retry. */
export const FailureBannerDefault: Story = {
	name: "FailureBanner",
	render: () => (
		<div className="max-w-md">
			<FailureBanner
				title="The daily limit was not saved"
				message="The server answered 500 Internal Server Error."
				reportHref="https://github.com/remit-mail/reader/issues/new"
			/>
		</div>
	),
};

/** A failure the reader can retry from the banner. */
export const FailureBannerWithRetry: Story = {
	name: "FailureBanner with retry",
	render: () => (
		<div className="max-w-md">
			<FailureBanner
				title="The daily limit was not saved"
				message="The server answered 500 Internal Server Error."
				reportHref="https://github.com/remit-mail/reader/issues/new"
				onRetry={() => undefined}
			/>
		</div>
	),
};

/**
 * An `ErrorBanner` names its own severity out loud rather than leaving colour
 * to carry the meaning. Every error banner carries a prefilled report link, so
 * reporting a failure the user cannot act on is one click. The hrefs here stand
 * in for the real report URL, which the app builds from build-time constants
 * Storybook has no `define` for.
 *
 * A mutation that failed, with the reason underneath and a way out.
 */
export const ErrorBannerFailed: Story = {
	name: "ErrorBanner",
	render: () => (
		<ErrorBanner
			id="banner-1"
			onDismiss={dismiss}
			severity="error"
			title="Couldn't move message"
			detail="Connection reset by peer"
			action={{ kind: "link", label: "Report an issue", href: REPORT_URL }}
		/>
	),
};

/** Nothing more to say than the title — the report link still stands. */
export const ErrorBannerNoDetail: Story = {
	name: "ErrorBanner without detail",
	render: () => (
		<ErrorBanner
			id="banner-1"
			onDismiss={dismiss}
			severity="error"
			title="Couldn't move message"
			action={{ kind: "link", label: "Report an issue", href: REPORT_URL }}
		/>
	),
};

/** Something degraded rather than broke. */
export const ErrorBannerWarning: Story = {
	name: "ErrorBanner warning",
	render: () => (
		<ErrorBanner
			id="banner-1"
			onDismiss={dismiss}
			severity="warning"
			title="Draft saved locally"
			detail="The server did not answer, so this draft has not been uploaded."
		/>
	),
};

/** A statement of fact, not a problem. */
export const ErrorBannerInfo: Story = {
	name: "ErrorBanner info",
	render: () => (
		<ErrorBanner
			id="banner-1"
			onDismiss={dismiss}
			severity="info"
			title="Sync finished"
			detail="1,204 messages are up to date."
		/>
	),
};

const spellcheckStopped = (
	<ErrorBanner
		id="banner-1"
		onDismiss={dismiss}
		severity="warning"
		title="Spellcheck stopped"
		detail="Spellcheck for en is off: the checker could not start. Your browser is checking this message instead. Failed to fetch dynamically imported module."
		action={{ kind: "link", label: "Report this", href: REPORT_URL }}
	/>
);

/**
 * The spellchecker stopping (#707): the writer cannot fix this one, so the
 * banner says what stopped, what is happening instead, and offers the report
 * already filled in.
 */
export const ErrorBannerWithActionLink: Story = {
	name: "ErrorBanner with action link",
	render: () => spellcheckStopped,
};

/** The action link on the dark theme. */
export const ErrorBannerWithActionLinkDark: Story = {
	name: "ErrorBanner with action link (dark)",
	parameters: { theme: "dark" },
	render: () => spellcheckStopped,
};

const stacked: ErrorBannerEntry[] = [
	{
		id: "move-failed",
		createdAt: 0,
		severity: "error",
		title: "Couldn't move message",
		detail: "Connection reset by peer",
		action: { kind: "link", label: "Report an issue", href: REPORT_URL },
	},
	{
		id: "draft-local",
		createdAt: 1,
		severity: "warning",
		title: "Draft saved locally",
		detail: "The server did not answer, so this draft has not been uploaded.",
	},
];

function StackHost() {
	const [errors, setErrors] = useState(stacked);
	return (
		<ErrorBannerStack
			errors={errors}
			onDismiss={(id) => setErrors((prev) => prev.filter((e) => e.id !== id))}
		/>
	);
}

/**
 * The banners the app has raised, newest last, each dismissed on its own.
 * Dismissing the first leaves the next one in place.
 */
export const ErrorBannerStackDismiss: Story = {
	name: "ErrorBannerStack",
	render: () => <StackHost />,
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		await expect(canvas.getByText("Couldn't move message")).toBeVisible();
		await expect(canvas.getByText("Draft saved locally")).toBeVisible();
		await userEvent.click(
			canvas.getByRole("button", { name: "Dismiss error" }),
		);
		await expect(canvas.queryByText("Couldn't move message")).toBeNull();
		await expect(canvas.getByText("Draft saved locally")).toBeVisible();
	},
};
