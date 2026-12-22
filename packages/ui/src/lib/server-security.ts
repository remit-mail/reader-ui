export type ServerSecurity = "tls" | "starttls" | "none";

export function securityToApi(security: ServerSecurity): {
	tls: boolean;
	startTls: boolean;
} {
	return {
		tls: security === "tls",
		startTls: security === "starttls",
	};
}
