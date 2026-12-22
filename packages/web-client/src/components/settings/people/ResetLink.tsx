import { Button } from "@remit/ui";
import { Check, Copy } from "@remit/ui/icons";
import { useEffect, useRef, useState } from "react";

interface ResetLinkProps {
	email: string;
	resetUrl: string;
	onDone: () => void;
}

/**
 * The reset link, shown once above the people. Only Done takes it away, so the
 * link is not lost by accident. It lives in memory only.
 */
export function ResetLink({ email, resetUrl, onDone }: ResetLinkProps) {
	const [copied, setCopied] = useState(false);
	const [copyFailed, setCopyFailed] = useState(false);

	const headingRef = useRef<HTMLHeadingElement>(null);

	useEffect(() => headingRef.current?.focus(), []);

	const copy = () => {
		navigator.clipboard
			.writeText(resetUrl)
			.then(() => {
				setCopyFailed(false);
				setCopied(true);
			})
			.catch(() => setCopyFailed(true));
	};

	return (
		<section
			aria-label={`Reset link for ${email}`}
			className="max-w-xl space-y-4 rounded-lg bg-card p-4 text-dense text-muted-foreground shadow-soft"
		>
			<h2
				ref={headingRef}
				tabIndex={-1}
				className="font-semibold text-foreground outline-none"
			>
				Reset link for {email}
			</h2>
			<p>
				They are signed out everywhere. Give them this link, by message or in
				person. It works once, for 24 hours.
			</p>
			<div className="flex flex-col gap-2 sm:flex-row sm:items-center">
				<Button
					variant="primary"
					size="sm"
					icon={
						copied ? (
							<Check className="size-3.5" />
						) : (
							<Copy className="size-3.5" />
						)
					}
					onClick={copy}
				>
					{copied ? "Copied" : "Copy"}
				</Button>
				<input
					readOnly
					tabIndex={-1}
					value={resetUrl}
					aria-label={`Reset link for ${email}`}
					onFocus={(event) => event.currentTarget.select()}
					className="min-w-0 flex-1 rounded-md border border-border bg-card px-2 py-1.5 font-mono text-xs text-foreground sm:order-first"
				/>
			</div>
			{copyFailed && (
				<p className="text-xs text-destructive" role="alert">
					Copying did not work in this browser. Select the link and copy it by
					hand.
				</p>
			)}
			<p>
				You see this link only now. Leave this page and it is gone. Make a new
				one if it gets lost.
			</p>
			<Button variant="secondary" size="sm" onClick={onDone}>
				Done
			</Button>
		</section>
	);
}
