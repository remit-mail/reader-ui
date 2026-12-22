import { Download, ExternalLink } from "../icons.js";
import { ButtonLink } from "./button-link.js";
import { formatReleaseDate, type ReleaseInfo } from "./self-update.js";
import { SidePanel } from "./side-panel.js";
import { Button } from "./ui/button.js";

export interface SelfUpdateConsentProps {
	open: boolean;
	currentVersion: string;
	release: ReleaseInfo;
	/**
	 * Whether installing this release runs a database migration during the
	 * offline window. Stated only when the surface reports both schema versions
	 * and the new one is higher; silence otherwise.
	 */
	appliesSchemaMigration?: boolean;
	onClose: () => void;
	onConfirm: () => void;
}

const consequences = [
	"Remit restarts. Mail stops loading for about a minute and this page will lose its connection while that happens.",
	"Nothing is sent, deleted or moved. Your mail stays at your provider.",
	"If the new version does not come back up, the version you are running now is restored automatically.",
];

/**
 * Consent before the server replaces itself. Reflects what will happen in the
 * user's terms, in the order they will feel it, and leaves the way back open
 * until the moment they commit.
 */
export function SelfUpdateConsent({
	open,
	currentVersion,
	release,
	appliesSchemaMigration = false,
	onClose,
	onConfirm,
}: SelfUpdateConsentProps) {
	return (
		<SidePanel
			open={open}
			onClose={onClose}
			title={`Install Remit ${release.version}?`}
			description={`You are on ${currentVersion}. ${release.version} was released ${formatReleaseDate(release.releasedAt)}.`}
			footer={
				<>
					<Button variant="ghost" onClick={onClose}>
						Not now
					</Button>
					<Button onClick={onConfirm}>
						<Download />
						Install and restart
					</Button>
					<ButtonLink
						variant="secondary"
						target="_blank"
						rel="noopener noreferrer"
						href={release.releaseNotesUrl}
					>
						<ExternalLink />
						Release notes
					</ButtonLink>
				</>
			}
		>
			<p className="text-sm text-muted-foreground">{release.summary}</p>
			<ul className="grid list-disc gap-2 pl-4 text-sm text-muted-foreground">
				{consequences.map((line) => (
					<li key={line}>{line}</li>
				))}
				{appliesSchemaMigration && (
					<li>
						This version updates the database while Remit is offline. The step
						forward cannot be undone by hand, but a failed start is still rolled
						back to the version and data you have now.
					</li>
				)}
			</ul>
			<p className="text-xs text-faint">
				Good moment for this: when you are not waiting on a message.
			</p>
		</SidePanel>
	);
}
