import {
	APP_BUILD_TIME,
	APP_RELEASE,
	APP_SHORT_SHA,
	RELEASE_URL,
} from "../../lib/app-info";

export interface AppVersionProps {
	/** The release, or the commit of a build that has none. */
	version?: string;
	/** The page of the release. Without one the version has no link. */
	releaseUrl?: string;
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
	version = APP_RELEASE ?? APP_SHORT_SHA,
	releaseUrl = RELEASE_URL,
	buildTime = APP_BUILD_TIME,
}: AppVersionProps) {
	return (
		<p className="text-xs text-faint">
			Version{" "}
			{releaseUrl ? (
				<a
					href={releaseUrl}
					target="_blank"
					rel="noopener noreferrer"
					className="font-mono hover:text-muted-foreground hover:underline"
				>
					{version}
				</a>
			) : (
				<span className="font-mono">{version}</span>
			)}
			{" · "}
			<span>Built {formatBuildTime(buildTime)}</span>
		</p>
	);
}
