import { Lru, RateLimiter } from './lru';
import { DEFAULT_LOCALE, UpstreamError } from './providers';
import type { ClientInfo, ProxyOptions } from './types';

/** Feature names the widget may report. Anything else is rejected, so counts can't be polluted. */
const EVENT_FEATURES = new Set([
  'profile',
  'textSize',
  'lineHeight',
  'textSpacing',
  'font',
  'boldText',
  'shortLines',
  'contrast',
  'saturation',
  'colourFilter',
  'colourStrength',
  'highlightLinks',
  'highlightHeadings',
  'bigCursor',
  'pauseAnimation',
  'hideImages',
  'readingGuide',
  'focusMode',
  'textMagnifier',
  'bigTargets',
  'focusOutline',
  'readAloud',
  'voiceCommands',
  'captions',
  'captionsBelow',
  'muteSound',
  'soundAlerts',
]);
const MAX_BODY = 8 * 1024;
const MAX_EVENT_KEYS = 2000;
// Control characters other than tab/newline have no place in text to be spoken.
// eslint-disable-next-line no-control-regex -- matching control characters is the point
const CONTROL_CHARS = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/;

const SECURITY_HEADERS: Record<string, string> = {
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'no-referrer',
  'Content-Security-Policy': "default-src 'none'; frame-ancestors 'none'",
  'Strict-Transport-Security': 'max-age=31536000; includeSubDomains',
  'Permissions-Policy': 'interest-cohort=()',
};

export type Handler = (req: Request, client: ClientInfo) => Promise<Response>;

/**
 * The whole API as one Web-standard fetch handler, shared by the Node server and the Worker.
 *
 *   GET  /healthz         liveness
 *   GET  /v1/voices       locales this deployment can voice
 *   POST /v1/tts          { text, lang, rate } -> audio/mpeg
 *   POST /v1/events       { v: 1, events: [{ f, v }] } -> 204   (anonymous counts, opt-in)
 *   GET  /v1/stats        counts, with Authorization: Bearer <ADMIN_TOKEN>
 *
 * Privacy: request text and client IPs are never logged or persisted. The IP is used only as an
 * in-memory rate-limit key for at most 60 seconds.
 */
export function createHandler(opts: ProxyOptions): Handler {
  const now = opts.now ?? Date.now;
  const log = opts.log ?? (() => undefined);
  const limiter = new RateLimiter(opts.ratePerMinute, now);
  const eventLimiter = new RateLimiter(opts.ratePerMinute, now);
  const cache = new Lru<string, Uint8Array>(opts.cacheEntries);
  const inflight = new Map<string, Promise<Uint8Array>>();
  const counts = new Map<string, number>();
  const origins = new Set(opts.allowedOrigins);

  const json = (status: number, body: unknown, extra: Record<string, string> = {}) =>
    new Response(status === 204 ? null : JSON.stringify(body), {
      status,
      headers: {
        ...SECURITY_HEADERS,
        'Content-Type': 'application/json; charset=utf-8',
        'Cache-Control': 'no-store',
        ...extra,
      },
    });

  const cors = (origin: string | null): Record<string, string> =>
    origin && origins.has(origin)
      ? { 'Access-Control-Allow-Origin': origin, Vary: 'Origin' }
      : { Vary: 'Origin' };

  return async (req, client) => {
    const started = now();
    const url = new URL(req.url);
    let path = url.pathname;
    if (opts.basePath && path.startsWith(opts.basePath))
      path = path.slice(opts.basePath.length) || '/';
    const origin = req.headers.get('Origin');
    const res = await route(req, path, url, origin, client).catch((err) => {
      log({ level: 'error', msg: 'unhandled', err: String(err) });
      return json(500, { error: 'internal' });
    });
    for (const [k, v] of Object.entries(cors(origin))) res.headers.set(k, v);
    log({ method: req.method, path, status: res.status, ms: now() - started });
    return res;
  };

  async function route(
    req: Request,
    path: string,
    url: URL,
    origin: string | null,
    client: ClientInfo,
  ): Promise<Response> {
    if (req.method === 'OPTIONS') {
      if (!origin || !origins.has(origin)) return json(403, { error: 'origin_not_allowed' });
      return new Response(null, {
        status: 204,
        headers: {
          ...SECURITY_HEADERS,
          'Access-Control-Allow-Methods': 'GET, POST',
          'Access-Control-Allow-Headers': 'Content-Type',
          'Access-Control-Max-Age': '600',
        },
      });
    }
    if (path === '/healthz' && req.method === 'GET')
      return json(200, { ok: true, provider: opts.provider.id });
    if (path === '/v1/voices' && req.method === 'GET')
      return json(200, { locales: opts.provider.locales });
    if (path === '/v1/tts')
      return req.method === 'POST'
        ? tts(req, origin, client)
        : json(405, { error: 'method_not_allowed' }, { Allow: 'POST' });
    if (path === '/v1/events') {
      if (!opts.eventsEnabled) return json(404, { error: 'not_found' });
      return req.method === 'POST'
        ? events(req, origin, client)
        : json(405, { error: 'method_not_allowed' }, { Allow: 'POST' });
    }
    if (path === '/v1/stats' && req.method === 'GET' && opts.adminToken) return stats(req);
    return json(404, { error: 'not_found' });
  }

  async function readJson(req: Request): Promise<unknown | Response> {
    const type = req.headers.get('Content-Type') ?? '';
    // sendBeacon may send text/plain; accept it only as a JSON body.
    if (!/^(application\/json|text\/plain)\b/i.test(type))
      return json(415, { error: 'unsupported_media_type' });
    const declared = Number(req.headers.get('Content-Length') ?? '0');
    if (declared > MAX_BODY) return json(413, { error: 'too_large' });
    // Chunked bodies have no Content-Length: stop reading as soon as the cap is passed.
    const text = await readLimited(req, MAX_BODY);
    if (text === null) return json(413, { error: 'too_large' });
    try {
      return JSON.parse(text);
    } catch {
      return json(400, { error: 'invalid_json' });
    }
  }

  async function tts(req: Request, origin: string | null, client: ClientInfo): Promise<Response> {
    if (!origin || !origins.has(origin)) return json(403, { error: 'origin_not_allowed' });
    const wait = limiter.hit(client.ip);
    if (wait) return json(429, { error: 'rate_limited' }, { 'Retry-After': String(wait) });

    const body = await readJson(req);
    if (body instanceof Response) return body;
    const { text, lang, rate } = (body ?? {}) as Record<string, unknown>;
    if (typeof text !== 'string' || !text.trim()) return json(400, { error: 'text_required' });
    const clean = text.normalize('NFC').replace(/\s+/g, ' ').trim();
    if (clean.length > opts.maxTextLength)
      return json(413, { error: 'text_too_long', max: opts.maxTextLength });
    if (CONTROL_CHARS.test(clean)) return json(400, { error: 'invalid_text' });
    const locale = toLocale(lang);
    if (!locale || !opts.provider.locales.includes(locale))
      return json(422, { error: 'language_not_supported' });
    const r = rate === undefined ? 1 : Number(rate);
    if (!Number.isFinite(r) || r < 0.5 || r > 2) return json(400, { error: 'invalid_rate' });

    const key = await sha256(`${opts.provider.id}|${locale}|${r}|${clean}`);
    let audio = cache.get(key);
    if (!audio) {
      let p = inflight.get(key);
      if (!p) {
        p = opts.provider.synthesize(
          { text: clean, locale, rate: r },
          AbortSignal.timeout(opts.upstreamTimeoutMs),
        );
        inflight.set(key, p);
      }
      try {
        audio = await p;
        cache.set(key, audio);
      } catch (err) {
        const status = err instanceof UpstreamError ? err.status : 0;
        log({ level: 'warn', msg: 'upstream_failed', status });
        return json(status === 429 ? 503 : 502, { error: 'upstream_unavailable' });
      } finally {
        inflight.delete(key);
      }
    }
    return new Response(audio as BodyInit, {
      status: 200,
      headers: {
        ...SECURITY_HEADERS,
        'Content-Type': 'audio/mpeg',
        'Cache-Control': 'private, max-age=86400',
        'Content-Length': String(audio.byteLength),
      },
    });
  }

  async function events(
    req: Request,
    origin: string | null,
    client: ClientInfo,
  ): Promise<Response> {
    if (!origin || !origins.has(origin)) return json(403, { error: 'origin_not_allowed' });
    if (eventLimiter.hit(client.ip)) return json(429, { error: 'rate_limited' });
    const body = await readJson(req);
    if (body instanceof Response) return body;
    const list = (body as { events?: unknown })?.events;
    if (!Array.isArray(list) || list.length > 50) return json(400, { error: 'invalid_events' });
    for (const e of list) {
      const { f, v } = (e ?? {}) as Record<string, unknown>;
      if (typeof f !== 'string' || !EVENT_FEATURES.has(f)) continue;
      if (typeof v !== 'string' || !/^[a-zA-Z0-9.]{1,20}$/.test(v)) continue;
      const k = `${f}=${v}`;
      if (!counts.has(k) && counts.size >= MAX_EVENT_KEYS) continue;
      counts.set(k, (counts.get(k) ?? 0) + 1);
    }
    return json(204, null);
  }

  async function stats(req: Request): Promise<Response> {
    const auth = req.headers.get('Authorization') ?? '';
    const token = auth.startsWith('Bearer ') ? auth.slice(7) : '';
    if (!(await timingSafeEqual(token, opts.adminToken!)))
      return json(401, { error: 'unauthorized' }, { 'WWW-Authenticate': 'Bearer' });
    return json(200, {
      counts: Object.fromEntries([...counts].sort((a, b) => b[1] - a[1])),
      cacheEntries: cache.size,
    });
  }
}

async function readLimited(req: Request, max: number): Promise<string | null> {
  if (!req.body) return '';
  const reader = req.body.getReader();
  const chunks: Uint8Array[] = [];
  let size = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > max) {
      await reader.cancel().catch(() => undefined);
      return null;
    }
    chunks.push(value);
  }
  const all = new Uint8Array(size);
  let offset = 0;
  for (const c of chunks) {
    all.set(c, offset);
    offset += c.byteLength;
  }
  return new TextDecoder().decode(all);
}

function toLocale(lang: unknown): string | null {
  if (typeof lang !== 'string' || !/^[a-zA-Z]{2,3}(-[a-zA-Z0-9]{2,8})?$/.test(lang)) return null;
  const [p, region] = lang.split('-');
  return region
    ? `${p!.toLowerCase()}-${region.toUpperCase()}`
    : (DEFAULT_LOCALE[p!.toLowerCase()] ?? null);
}

async function sha256(s: string): Promise<string> {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

/** Compares digests so neither length nor content leaks through timing. */
async function timingSafeEqual(a: string, b: string): Promise<boolean> {
  const [x, y] = await Promise.all([sha256(a), sha256(b)]);
  let diff = 0;
  for (let i = 0; i < x.length; i++) diff |= x.charCodeAt(i) ^ y.charCodeAt(i);
  return diff === 0 && a.length > 0;
}
