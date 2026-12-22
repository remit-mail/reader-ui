import { McpErrorNotice } from "./mcp-error-notice.js";
import { McpPage, type McpPageError } from "./mcp-page.js";
import { Button } from "./ui/button.js";
import { Field, FieldLabel } from "./ui/field.js";
import { Input } from "./ui/input.js";

export interface McpLoginPageProps {
	hiddenFields: Readonly<Record<string, string>>;
	email?: string;
	error?: McpPageError;
}

export function McpLoginPage({
	hiddenFields,
	email,
	error,
}: McpLoginPageProps) {
	return (
		<McpPage
			heading="Sign in to remit"
			intro="Use the email and password you sign in to remit with."
		>
			{error && <McpErrorNotice error={error} />}
			<form method="post" className="flex flex-col gap-4">
				{Object.entries(hiddenFields).map(([name, value]) => (
					<input key={name} type="hidden" name={name} value={value} />
				))}
				<Field>
					<FieldLabel htmlFor="mcp-email">Email</FieldLabel>
					<Input
						id="mcp-email"
						name="email"
						type="email"
						autoComplete="username"
						defaultValue={email}
						placeholder="you@example.com"
						required
					/>
				</Field>
				<Field>
					<FieldLabel htmlFor="mcp-password">Password</FieldLabel>
					<Input
						id="mcp-password"
						name="password"
						type="password"
						autoComplete="current-password"
						placeholder="Your password"
						required
					/>
				</Field>
				<Button type="submit">Sign in</Button>
			</form>
		</McpPage>
	);
}
