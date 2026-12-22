export const COGNITO_FOOTER_NOTE = "Secure sign-in powered by AWS Cognito";

export interface AuthFooterProps {
	note?: string;
}

export function AuthFooter(props?: AuthFooterProps) {
	const note = props?.note ?? "Secure sign-in";
	return (
		<div className="text-center pt-5">
			<p className="text-xs text-muted-foreground">{note}</p>
		</div>
	);
}
