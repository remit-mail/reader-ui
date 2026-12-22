export type ServerSecurity = "tls" | "starttls" | "none";

export const serverSecurityOptions: { value: ServerSecurity; label: string }[] =
	[
		{ value: "tls", label: "TLS/SSL" },
		{ value: "starttls", label: "STARTTLS" },
		{ value: "none", label: "None (insecure)" },
	];

export function securityToApi(security: ServerSecurity): {
	tls: boolean;
	startTls: boolean;
} {
	return {
		tls: security === "tls",
		startTls: security === "starttls",
	};
}
