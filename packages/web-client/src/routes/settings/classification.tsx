import { createFileRoute } from "@tanstack/react-router";
import { ClassificationPanel } from "../../components/settings/classification/ClassificationPanel";
import { SettingsPage } from "../../components/settings/SettingsPage";

export const Route = createFileRoute("/settings/classification")({
	component: ClassificationSettings,
});

const classificationHelp = (
	<div className="space-y-3">
		<p>
			A model labels new mail: spam and phishing, priority, personal, and a
			category. With classification off, or when a call fails, the built-in
			rules label it.
		</p>
		<p>
			The API key is stored encrypted on the server and never sent back to the
			browser. When you connect OpenRouter, it gives Remit a key of its own.
			Test connection sends one built-in sample message, with the form as it
			stands, and changes nothing.
		</p>
	</div>
);

function ClassificationSettings() {
	return (
		<SettingsPage
			activeId="classification"
			title="Mail classification"
			description="Label new mail with a model. Mail already in your folders keeps its labels."
			help={classificationHelp}
		>
			<ClassificationPanel />
		</SettingsPage>
	);
}
