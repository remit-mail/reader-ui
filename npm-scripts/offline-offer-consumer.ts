import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { createHash, X509Certificate } from "node:crypto";
import { once } from "node:events";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import type { Server } from "node:http";
import { createServer } from "node:https";
import type { AddressInfo } from "node:net";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { chromium } from "playwright";

const HOST = "mail.test";
const question = "Do you want Remit to make your email available offline?";

/** A certificate that a server signed itself, as a new self-hosted one does. */
const selfSigned = () => {
	const directory = mkdtempSync(join(tmpdir(), "remit-certificate-"));
	try {
		const [key, cert] = ["key.pem", "cert.pem"].map((name) =>
			join(directory, name),
		);
		execFileSync(
			"openssl",
			`req -x509 -newkey rsa:2048 -nodes -days 2 -subj /CN=${HOST} -addext subjectAltName=DNS:${HOST} -keyout ${key} -out ${cert}`.split(
				" ",
			),
			{ stdio: "pipe" },
		);
		return { key: readFileSync(key), cert: readFileSync(cert) };
	} finally {
		rmSync(directory, { recursive: true, force: true });
	}
};

/**
 * The app asks about saving mail only where the browser took its worker, and
 * says elsewhere what is missing. Without a worker, a tab still moves to a new
 * version.
 */
export async function testOfflineOffer(
	server: Server,
	serveNext: (next: boolean) => void,
): Promise<void> {
	const certificate = selfSigned();
	const secure = createServer(certificate, (request, response) =>
		server.emit("request", request, response),
	);
	secure.listen(0, "127.0.0.1");
	await once(secure, "listening");
	const at = (scheme: string, { address }: { address: Server["address"] }) =>
		`${scheme}://${HOST}:${(address() as AddressInfo).port}`;
	const http = at("http", { address: () => server.address() });
	const https = at("https", { address: () => secure.address() });

	const open = async (origin: string, trusted: boolean) => {
		const publicKey = new X509Certificate(certificate.cert).publicKey.export({
			type: "spki",
			format: "der",
		});
		const browser = await chromium.launch({
			channel: "chromium",
			args: [
				"--no-sandbox",
				`--host-resolver-rules=MAP ${HOST} 127.0.0.1`,
				...(trusted
					? [
							`--ignore-certificate-errors-spki-list=${createHash("sha256").update(publicKey).digest("base64")}`,
						]
					: []),
			],
		});
		// The person went past the browser's warning about the certificate.
		const context = await browser.newContext({ ignoreHTTPSErrors: !trusted });
		await context.addInitScript(() => {
			localStorage.setItem("pwa-offline-test", "yes");
			localStorage.setItem("pwa-auth", "better");
		});
		const page = await context.newPage();
		await page.goto(`${origin}/settings/advanced`);
		return { browser, page };
	};

	serveNext(false);
	try {
		const trusted = await open(https, true);
		await trusted.page.getByText(question).waitFor();
		await trusted.browser.close();

		for (const [origin, sentence] of [
			[http, "To read mail without a connection, this server needs https."],
			[
				https,
				"To read mail without a connection, this browser first has to trust the certificate of this server, which you can download below.",
			],
		]) {
			const { browser, page } = await open(origin, false);
			await page.getByText(sentence, { exact: true }).waitFor();
			assert.equal(await page.getByText(question).count(), 0, origin);
			assert.equal(
				await page.getByRole("checkbox", { name: /offline/ }).count(),
				0,
				origin,
			);
			assert.equal(
				await page
					.getByRole("link", { name: "v1.2.3", exact: true })
					.getAttribute("href"),
				"https://github.com/remit-mail/reader/releases/tag/v1.2.3",
			);

			serveNext(true);
			await page.evaluate(() => void window.pwaTest.loadProbe());
			await page.waitForFunction(
				() => window.pwaTest?.version === "consumer-pwa-v2",
			);
			serveNext(false);
			await browser.close();
		}
		console.log(
			"Offline offer OK: asked only with a trusted certificate, explained over http and with an untrusted one, and both still move to a new version.",
		);
	} finally {
		serveNext(false);
		secure.closeAllConnections();
		secure.close();
	}
}
