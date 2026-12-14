import { createServer, type IncomingHttpHeaders } from 'http';
import type { AddressInfo } from 'net';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { PublishError } from '../src/core/micropub';
import { send } from '../src/http';

// A real server on this computer, which `secure` lets plain http reach: what
// arrives there is what a site gets.
let base = '';
let received: { headers: IncomingHttpHeaders; body: string } | null = null;
const server = createServer((req, res) => {
	// An answer cut off halfway: it promises more than it sends, and the connection closes.
	if (req.url === '/dropped') {
		res.writeHead(200, { 'Content-Length': '100' });
		res.write('half', () => res.socket?.destroy());
		return;
	}
	const chunks: Buffer[] = [];
	req.on('data', (chunk: Buffer) => chunks.push(chunk));
	req.on('end', () => {
		received = { headers: req.headers, body: Buffer.concat(chunks).toString('utf8') };
		res.writeHead(201, { Location: '/log/x/' }).end();
	});
});
beforeAll(() => new Promise<void>((resolve) => server.listen(0, '127.0.0.1', () => {
	base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
	resolve();
})));
afterAll(() => new Promise<void>((resolve) => server.close(() => resolve())));

describe('send', () => {
	it('sends a body with its length, not in chunks', async () => {
		const body = '{"name": ["Ännë"]}';
		const response = await send(`${base}/micropub`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body });
		expect(response.status).toBe(201);
		expect(response.headers.location).toBe('/log/x/');
		expect(received?.body).toBe(body);
		expect(received?.headers['content-length']).toBe(String(Buffer.byteLength(body)));
		expect(received?.headers['transfer-encoding']).toBeUndefined();
	});

	it('sends bytes with their length too', async () => {
		const bytes = new Uint8Array([0, 1, 2, 3, 255]);
		await send(`${base}/media`, { method: 'POST', headers: { 'Content-Type': 'image/png' }, body: bytes });
		expect(received?.headers['content-length']).toBe('5');
	});

	it('says it couldn\'t reach the site when the answer stops halfway', async () => {
		const error = await send(`${base}/dropped`).catch((e: unknown) => e);
		expect(error).toBeInstanceOf(PublishError);
		expect((error as Error).message).toMatch(/^Couldn't reach 127\.0\.0\.1:\d+: /);
	});
	it('says the site may have acted when the answer to a change stops halfway', async () => {
		const error = await send(`${base}/dropped`, { method: 'POST', body: '{}' }).catch((e: unknown) => e);
		expect(error).toBeInstanceOf(PublishError);
		expect((error as Error).message).toMatch(
			/^The connection to 127\.0\.0\.1:\d+ broke off while it was answering, so your site may have done what you asked already\. Check your site before you try again \(.+\)\.$/,
		);
	});

	it("says it couldn't reach the site when the answer to a question stops halfway", async () => {
		const error = await send(`${base}/dropped`).catch((e: unknown) => e);
		expect(error).toBeInstanceOf(PublishError);
		expect((error as Error).message).toMatch(/^Couldn't reach 127\.0\.0\.1:\d+: /);
	});
});
