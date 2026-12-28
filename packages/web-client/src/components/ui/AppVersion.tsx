import {
	APP_BUILD_TIME,
	APP_RELEASE,
	APP_SHORT_SHA,
	releaseUrl,
} from "../../lib/app-info";

export interface AppVersionProps {
	/** The release, linked to its page. A build without one shows its commit. */
	release?: string;
	sha?: string;
	/** Override build time ISO string. Defaults to the build-time constant. */
	buildTime?: string;
}

function formatBuildTime(iso: string): string {
	try {
		return new Date(iso).toLocaleString(undefined, {
			year: "numeric",
			month: "short",
			day: "numeric",
			hour: "2-digit",
			minute: "2-digit",
		});
	} catch {
		return iso;
	}
}

export function AppVersion({
	release = APP_RELEASE,
	sha = APP_SHORT_SHA,
	buildTime = APP_BUILD_TIME,
}: AppVersionProps) {
	return (
		<p className="text-xs text-faint">
			Version{" "}
			{release ? (
				<a
					href={releaseUrl(release)}
					target="_blank"
					rel="noopener noreferrer"
					className="font-mono hover:text-muted-foreground hover:underline"
				>
					{release}
				</a>
			) : (
				<span className="font-mono">{sha}</span>
			)}
			{" · "}
			<span>Built {formatBuildTime(buildTime)}</span>
		</p>
	);
}
