// @vitest-environment node
// (browser-like environments strip the forbidden `Origin` header from Request objects)
import { describe, expect, it, vi } from 'vitest';
import { optionsFromEnv } from '../src/config';
import { createHandler } from '../src/handler';
import { azureProvider, escapeXml, mockProvider } from '../src/providers';
import type { ProxyOptions } from '../src/types';

const ORIGIN = 'https://portal.example.gov.in';
const base = (o: Partial<ProxyOptions> = {}): ProxyOptions => ({
  provider: mockProvider(),
  allowedOrigins: [ORIGIN],
  maxTextLength: 500,
  ratePerMinute: 5,
  cacheEntries: 10,
  eventsEnabled: true,
  adminToken: 'a-very-long-admin-token-for-tests',
  basePath: '',
  upstreamTimeoutMs: 2000,
  ...o,
});

const post = (path: string, body: unknown, headers: Record<string, string> = {}) =>
  new Request(`https://api.example.gov.in${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Origin: ORIGIN, ...headers },
    body: typeof body === 'string' ? body : JSON.stringify(body),
  });
const client = { ip: '203.0.113.7' };

describe('POST /v1/tts', () => {
  it('returns audio for a valid request, with security and CORS headers', async () => {
    const h = createHandler(base());
    const res = await h(post('/v1/tts', { text: 'नमस्ते।', lang: 'hi', rate: 1 }), client);
    expect(res.status).toBe(200);
    expect(res.headers.get('Content-Type')).toBe('audio/mpeg');
    expect(res.headers.get('Access-Control-Allow-Origin')).toBe(ORIGIN);
    expect(res.headers.get('X-Content-Type-Options')).toBe('nosniff');
    expect(new Uint8Array(await res.arrayBuffer()).slice(0, 3)).toEqual(
      new Uint8Array([0x49, 0x44, 0x33]),
    );
  });

  it('rejects unknown and missing origins', async () => {
    const h = createHandler(base());
    expect(
      (
        await h(
          post('/v1/tts', { text: 'hi', lang: 'en' }, { Origin: 'https://evil.example' }),
          client,
        )
      ).status,
    ).toBe(403);
    const noOrigin = new Request('https://api.example.gov.in/v1/tts', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: '{}',
    });
    expect((await h(noOrigin, client)).status).toBe(403);
  });

  it('validates input', async () => {
    const h = createHandler(base({ ratePerMinute: 100 }));
    const cases: [unknown, number][] = [
      [{ lang: 'en' }, 400],
      [{ text: '   ', lang: 'en' }, 400],
      [{ text: 'x'.repeat(501), lang: 'en' }, 413],
      [{ text: 'ok', lang: 'xx' }, 422],
      [{ text: 'ok', lang: '../../etc' }, 422],
      [{ text: 'ok', lang: 'en', rate: 9 }, 400],
      [{ text: 'bad\u0007bell', lang: 'en' }, 400],
      ['{not json', 400],
    ];
    for (const [body, status] of cases)
      expect((await h(post('/v1/tts', body), client)).status, JSON.stringify(body)).toBe(status);
    const wrongType = post(
      '/v1/tts',
      { text: 'ok', lang: 'en' },
      { 'Content-Type': 'application/xml' },
    );
    expect((await h(wrongType, client)).status).toBe(415);
  });

  it('caps chunked bodies that have no Content-Length (memory DoS regression)', async () => {
    const h = createHandler(base({ ratePerMinute: 100 }));
    const big = new ReadableStream<Uint8Array>({
      start(c) {
        for (let i = 0; i < 20; i++) c.enqueue(new Uint8Array(1024).fill(97));
        c.close();
      },
    });
    const req = new Request('https://api.example.gov.in/v1/tts', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Origin: ORIGIN },
      body: big,
      duplex: 'half',
    } as RequestInit);
    expect((await h(req, client)).status).toBe(413);
  });

  it('rate limits per client', async () => {
    const h = createHandler(base({ ratePerMinute: 2 }));
    const send = () => h(post('/v1/tts', { text: 'one', lang: 'en' }), client);
    expect((await send()).status).toBe(200);
    expect((await send()).status).toBe(200);
    const limited = await send();
    expect(limited.status).toBe(429);
    expect(Number(limited.headers.get('Retry-After'))).toBeGreaterThan(0);
    expect(
      (await h(post('/v1/tts', { text: 'one', lang: 'en' }), { ip: '198.51.100.1' })).status,
    ).toBe(200);
  });

  it('caches per sentence and dedupes concurrent requests', async () => {
    const provider = mockProvider();
    const spy = vi.spyOn(provider, 'synthesize');
    const h = createHandler(base({ provider, ratePerMinute: 100 }));
    await Promise.all(
      [1, 2, 3].map(() => h(post('/v1/tts', { text: 'Same sentence.', lang: 'en' }), client)),
    );
    await h(post('/v1/tts', { text: 'Same  sentence.', lang: 'en-in' }), client);
    expect(spy).toHaveBeenCalledTimes(1);
  });

  it('hides upstream errors', async () => {
    const provider = {
      ...mockProvider(),
      synthesize: () => Promise.reject(new Error('key=SECRET leaked')),
    };
    const log = vi.fn();
    const h = createHandler(base({ provider, log }));
    const res = await h(post('/v1/tts', { text: 'x', lang: 'en' }), client);
    expect(res.status).toBe(502);
    expect(await res.text()).not.toContain('SECRET');
  });

  it('never logs request text or client IP', async () => {
    const log = vi.fn();
    const h = createHandler(base({ log }));
    await h(post('/v1/tts', { text: 'my private message', lang: 'en' }), client);
    const logged = JSON.stringify(log.mock.calls);
    expect(logged).not.toContain('private message');
    expect(logged).not.toContain(client.ip);
  });
});

describe('preflight, events and stats', () => {
  it('answers CORS preflight only for allowed origins', async () => {
    const h = createHandler(base());
    const pre = (origin: string) =>
      new Request('https://api.example.gov.in/v1/tts', {
        method: 'OPTIONS',
        headers: { Origin: origin },
      });
    expect((await h(pre(ORIGIN), client)).status).toBe(204);
    expect((await h(pre('https://evil.example'), client)).status).toBe(403);
  });

  it('counts only known features with safe values', async () => {
    const h = createHandler(base({ ratePerMinute: 100 }));
    const res = await h(
      post('/v1/events', {
        v: 1,
        events: [
          { f: 'textSize', v: '150' },
          { f: 'evil', v: 'x' },
          { f: 'contrast', v: '<script>' },
        ],
      }),
      client,
    );
    expect(res.status).toBe(204);
    const stats = await h(
      new Request('https://api.example.gov.in/v1/stats', {
        headers: { Authorization: 'Bearer a-very-long-admin-token-for-tests' },
      }),
      client,
    );
    expect(await stats.json()).toMatchObject({ counts: { 'textSize=150': 1 } });
  });

  it('stats need the admin token', async () => {
    const h = createHandler(base());
    const res = await h(
      new Request('https://api.example.gov.in/v1/stats', {
        headers: { Authorization: 'Bearer wrong' },
      }),
      client,
    );
    expect(res.status).toBe(401);
    const noToken = createHandler(base({ adminToken: undefined }));
    expect((await noToken(new Request('https://api.example.gov.in/v1/stats'), client)).status).toBe(
      404,
    );
  });

  it('supports a base path', async () => {
    const h = createHandler(base({ basePath: '/a11yw-api' }));
    expect((await h(new Request('https://x.gov.in/a11yw-api/healthz'), client)).status).toBe(200);
  });
});

describe('config and providers', () => {
  it('refuses a real provider without an origin allowlist', () => {
    expect(() => optionsFromEnv({ TTS_PROVIDER: 'google', GOOGLE_TTS_API_KEY: 'k' })).toThrow(
      /ALLOWED_ORIGINS/,
    );
    expect(() => optionsFromEnv({ ALLOWED_ORIGINS: '*' })).toThrow();
    expect(() => optionsFromEnv({ ADMIN_TOKEN: 'short' })).toThrow(/24/);
  });

  it('escapes SSML so text cannot inject markup', async () => {
    expect(escapeXml(`<break time="9s"/>&'`)).toBe('&lt;break time=&quot;9s&quot;/&gt;&amp;&apos;');
    const fetchImpl = vi.fn(async () => new Response(new Uint8Array([1])));
    const p = azureProvider('key', 'centralindia', fetchImpl as unknown as typeof fetch);
    await p.synthesize(
      { text: '</prosody><voice name="x">', locale: 'hi-IN', rate: 1 },
      new AbortController().signal,
    );
    const body = (fetchImpl.mock.calls[0] as unknown as [string, RequestInit])[1].body as string;
    expect(body).not.toContain('<voice name="x">');
    expect(body).toContain('&lt;/prosody&gt;');
  });

  it('validates the Azure region to prevent request forgery', () => {
    expect(() => azureProvider('k', 'evil.com/x?')).toThrow();
  });
});
