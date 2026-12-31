import { createServer } from 'node:http';
import type { IncomingMessage, ServerResponse } from 'node:http';
import { optionsFromEnv } from './config';
import { createHandler } from './handler';

const MAX_BODY = 8 * 1024;
const options = optionsFromEnv(process.env);
const handler = createHandler({
  ...options,
  log: (line) => console.log(JSON.stringify({ t: new Date().toISOString(), ...line })),
});
const trustProxy = process.env.TRUST_PROXY === 'true';

function clientIp(req: IncomingMessage): string {
  if (trustProxy) {
    const fwd = req.headers['x-forwarded-for'];
    const first = (Array.isArray(fwd) ? fwd[0] : fwd)?.split(',')[0]?.trim();
    if (first) return first;
  }
  return req.socket.remoteAddress ?? 'unknown';
}

async function readBody(req: IncomingMessage): Promise<Buffer | null> {
  const chunks: Buffer[] = [];
  let size = 0;
  for await (const chunk of req) {
    size += (chunk as Buffer).length;
    if (size > MAX_BODY) return null;
    chunks.push(chunk as Buffer);
  }
  return Buffer.concat(chunks);
}

async function onRequest(req: IncomingMessage, res: ServerResponse): Promise<void> {
  try {
    const hasBody = req.method === 'POST';
    const body = hasBody ? await readBody(req) : undefined;
    if (body === null) {
      res.writeHead(413, { 'Content-Type': 'application/json' }).end('{"error":"too_large"}');
      return;
    }
    const headers = new Headers();
    for (const [k, v] of Object.entries(req.headers)) if (typeof v === 'string') headers.set(k, v);
    const request = new Request(`http://${req.headers.host ?? 'localhost'}${req.url ?? '/'}`, {
      method: req.method,
      headers,
      body: body ? new Uint8Array(body) : undefined,
    });
    const response = await handler(request, { ip: clientIp(req) });
    res.writeHead(response.status, Object.fromEntries(response.headers));
    res.end(Buffer.from(await response.arrayBuffer()));
  } catch {
    if (!res.headersSent) res.writeHead(500, { 'Content-Type': 'application/json' });
    res.end('{"error":"internal"}');
  }
}

const port = Number(process.env.PORT ?? 8787);
const server = createServer((req, res) => void onRequest(req, res));
server.headersTimeout = 10_000;
server.requestTimeout = 15_000;
server.listen(port, () =>
  console.log(
    JSON.stringify({ msg: 'a11yw tts-proxy listening', port, provider: options.provider.id }),
  ),
);

for (const sig of ['SIGINT', 'SIGTERM'] as const)
  process.on(sig, () => server.close(() => process.exit(0)));
