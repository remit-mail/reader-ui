import { Button } from "@remit/ui";
import { useState } from "react";
import { DeleteAccountDialog } from "./DeleteAccountDialog";

export function DangerZone() {
	const [dialogOpen, setDialogOpen] = useState(false);

	return (
		<section className="mt-8 grid justify-items-start gap-3 pt-6">
			<h2 className="font-label text-destructive">Danger zone</h2>
			<div>
				<h3 className="text-sm font-medium">Delete your Remit account</h3>
				<p className="text-sm text-muted-foreground">
					Disconnects every account and erases Remit's copy of your mail,
					insights and preferences. Your mail at the providers is untouched.
				</p>
			</div>
			<Button variant="destructive" onClick={() => setDialogOpen(true)}>
				Delete your Remit account
			</Button>

			<DeleteAccountDialog
				open={dialogOpen}
				onClose={() => setDialogOpen(false)}
			/>
		</section>
	);
}
