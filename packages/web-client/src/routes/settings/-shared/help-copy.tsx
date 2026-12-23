import { Kbd } from "@remit/ui";

export const sendersHelp = (
	<div className="space-y-3">
		<p>
			<strong className="text-foreground">VIP</strong> senders get notification
			escalation, even when an account is quiet.
		</p>
		<p>
			<strong className="text-foreground">Muted</strong> senders never notify
			and stay out of the unified inbox. Their mail still syncs and stays
			searchable.
		</p>
		<p>
			<strong className="text-foreground">Blocked</strong> senders never load
			images and go straight to junk.
		</p>
		<p>
			Tip: flag from the keyboard on any message — <Kbd>v</Kbd> VIP,{" "}
			<Kbd>m</Kbd> mute, <Kbd>b</Kbd> block. Every rule an automation creates
			shows up here and can be removed.
		</p>
	</div>
);

export const accountsHelp = (
	<div className="space-y-3">
		<p>
			<strong className="text-foreground">Sync health</strong> shows the IMAP
			connection state and the last successful sync per account.
		</p>
		<p>
			<strong className="text-foreground">Error</strong> means the last
			connection attempt failed — the raw server response is shown on the card.
			Reconnect re-runs the connection test from the add-account wizard.
		</p>
		<p>
			<strong className="text-foreground">Muted</strong> accounts keep syncing
			but stay out of the unified inbox and unified counts.
		</p>
	</div>
);

export const appearanceHelp = (
	<div className="space-y-3">
		<p className="hidden desktop:block">
			<strong className="text-foreground">Density</strong> sets the spacing of
			message rows in a folder on a wide screen. Compact fits more rows;
			Comfortable gives each row more room.
		</p>
		<p>
			<strong className="text-foreground">Theme</strong> switches between light,
			dark, and system-preference modes instantly. The change takes effect
			across the whole app immediately.
		</p>
		<p className="text-xs text-faint">
			Preferences are stored locally in this browser. Server-side sync is coming
			soon.
		</p>
	</div>
);

export const advancedHelp = (
	<div className="space-y-3">
		<p>
			<strong className="text-foreground">Notification rules</strong> and data
			export are coming in a future release.
		</p>
	</div>
);

export const warningsHelp = (
	<div className="space-y-3">
		<p>
			A message that fails to sync three times shows here. A{" "}
			<strong className="text-foreground">retrying</strong> one is tried again
			every sync; a body that{" "}
			<strong className="text-foreground">gave up</strong> is not. Either leaves
			the list once it syncs.
		</p>
		<p>
			A message Remit cannot read is{" "}
			<strong className="text-foreground">set aside</strong> rather than
			skipped, and the folder keeps syncing. Setting one aside is a defect in
			Remit, so every entry can be reported with the diagnostics already
			attached.
		</p>
		<p>
			A report carries no folder name, subject, address, message content or
			error text.
		</p>
	</div>
);
