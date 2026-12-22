import { MessageBodyView } from "@remit/ui";
import type { Decorator, Meta, StoryObj } from "@storybook/react-vite";

/**
 * `MessageBodyView` is the single source of truth for rendering an email body:
 * it sanitizes the raw HTML (DOMPurify + privacy/XSS scrubbing), classifies it
 * as framed (designed mail) or plain (theme-aware), and hands the result to the
 * sandboxed `IsolatedEmailFrame`. The app's `MessageBody` and the kit reading
 * panes both compose it, so Storybook renders email exactly as the app does
 * (#940) — sandbox, flush layout and in-document overflow all visible.
 *
 * Unlike the `IsolatedEmailFrame` stories, these fixtures pass RAW author HTML:
 * the component runs the real sanitizer, so the layout-clamp `<style>` and the
 * image-blocking are produced here, not hand-prepended.
 */

// Marketing mail with two remote images — with images blocked the sanitizer
// swaps them for placeholders and the privacy notice slot reports the count.
const WITH_REMOTE_IMAGES = `
<div style="font-family: Helvetica, Arial, sans-serif; background:#ffffff; color:#1a1a1a; padding:20px;">
	<img src="https://tracker.example/hero.png" alt="Hero" width="560" />
	<h1 style="font-size:22px;">Summer sale</h1>
	<p>Up to 40% off everything this weekend.</p>
	<img src="https://tracker.example/footer.png" alt="Footer" width="560" />
</div>
`;

const COLUMN: Decorator = (Story) => (
	<div style={{ width: 720 }}>
		<Story />
	</div>
);

const meta: Meta<typeof MessageBodyView> = {
	title: "Mail/Reading",
	component: MessageBodyView,
	parameters: { layout: "padded" },
	argTypes: {
		isDark: { control: "boolean" },
		allowImages: { control: "boolean" },
	},
};
export default meta;

type Story = StoryObj<typeof MessageBodyView>;

/** Images blocked: the sanitizer swaps remote images for placeholders and the
 *  privacy notice reports the count via `renderBlockedNotice`. */
export const ImagesBlocked: Story = {
	args: {
		html: WITH_REMOTE_IMAGES,
		category: "marketing",
		allowImages: false,
		renderBlockedNotice: (count) => (
			<div className="mb-3 rounded-md bg-muted/50 px-3 py-2 text-dense text-muted-foreground">
				{count} image{count > 1 ? "s" : ""} blocked for privacy
			</div>
		),
	},
	decorators: [COLUMN],
};
