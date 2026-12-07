import { SpamDailyChart, type SpamDay } from "@remit/ui";
import type { Meta, StoryObj } from "@storybook/react-vite";

const DAY_MS = 24 * 60 * 60 * 1000;
const LAST_DAY = Date.UTC(2026, 10, 13);

const isoDay = (offset: number): string =>
	new Date(LAST_DAY - offset * DAY_MS).toISOString().slice(0, 10);

const spamPattern = [3, 5, 2, 6, 4, 1, 0, 4, 7, 3, 5, 2, 3, 6, 4];

const spamDaysFixture: SpamDay[] = Array.from({ length: 30 }, (_, i) => {
	const n = spamPattern[i % spamPattern.length] ?? 0;
	return {
		date: isoDay(29 - i),
		moved: n,
		warned: Math.ceil(n / 2),
	};
});

const meta = {
	title: "Mail/Spam & rescue",
	component: SpamDailyChart,
	parameters: { layout: "centered" },
	decorators: [
		(Story) => (
			<div className="w-80">
				<Story />
			</div>
		),
	],
	args: { title: "Spam", tone: "warning", days: spamDaysFixture },
} satisfies Meta<typeof SpamDailyChart>;
export default meta;

type Story = StoryObj<typeof meta>;

/** Thirty days of spam, moved under warned. */
export const Spam: Story = {};
