import { useState } from "react";
import { ChevronDown, ChevronRight } from "../icons.js";
import { Button } from "./ui/button.js";

export interface QuotedTextProps {
	/** Plain-text quote, used when no `html` is supplied. */
	text: string;
	/**
	 * Sanitized quoted HTML. Must already be DOMPurify'd by the caller — this
	 * component renders it via `dangerouslySetInnerHTML` and never sanitizes.
	 * Never pass raw, untrusted HTML here.
	 */
	html?: string;
	senderName?: string;
	date?: string;
}

/**
 * Collapsible quoted-message block for reply/forward compose. Renders a muted
 * attribution toggle ("<sender> on <date> wrote:") that expands to reveal the
 * quoted body. Presentational and self-contained: collapse state is internal,
 * sanitization is the caller's responsibility.
 */
export const QuotedText = ({
	text,
	html,
	senderName,
	date,
}: QuotedTextProps) => {
	const [isExpanded, setIsExpanded] = useState(false);

	if (!text && !html) return null;

	const attribution = [senderName, date].filter(Boolean).join(" on ");

	return (
		<div className="mt-2 px-3 pb-2">
			<Button
				variant="ghost"
				size="xs"
				onClick={() => setIsExpanded(!isExpanded)}
				aria-expanded={isExpanded}
				className="-ml-2.25 text-muted-foreground aria-expanded:bg-transparent aria-expanded:text-muted-foreground"
			>
				{isExpanded ? (
					<ChevronDown className="size-3" />
				) : (
					<ChevronRight className="size-3" />
				)}
				{attribution ? `${attribution} wrote:` : "Show quoted text"}
			</Button>
			{isExpanded && (
				<blockquote className="mt-2 pl-3 border-l-2 border-faint/30 text-dense text-muted-foreground [&_a]:text-primary [&_a]:underline [&_blockquote]:pl-3 [&_blockquote]:border-l-2 [&_blockquote]:border-faint/30">
					{html ? (
						// biome-ignore lint/security/noDangerouslySetInnerHtml: rendering sanitized HTML via email-sanitizer
						<div dangerouslySetInnerHTML={{ __html: html }} />
					) : (
						text.split("\n").map((line, i) => (
							// biome-ignore lint/suspicious/noArrayIndexKey: list is static, no stable id
							<p key={i} className="min-h-[1.2em]">
								{line}
							</p>
						))
					)}
				</blockquote>
			)}
		</div>
	);
};
