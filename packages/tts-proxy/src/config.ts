import { azureProvider, googleProvider, mockProvider } from './providers';
import type { ProxyOptions } from './types';

export type Env = Record<string, string | undefined>;

/**
 * Reads configuration from environment variables (see .env.example). Fails closed: a real
 * provider without an origin allowlist refuses to start, so a key can't be left open to the web.
 */
export function optionsFromEnv(env: Env, fetchImpl?: typeof fetch): ProxyOptions {
  const providerName = (env.TTS_PROVIDER ?? 'mock').toLowerCase();
  const provider =
    providerName === 'google'
      ? googleProvider(required(env, 'GOOGLE_TTS_API_KEY'), fetchImpl)
      : providerName === 'azure'
        ? azureProvider(
            required(env, 'AZURE_SPEECH_KEY'),
            required(env, 'AZURE_SPEECH_REGION'),
            fetchImpl,
          )
        : mockProvider();

  const allowedOrigins = (env.ALLOWED_ORIGINS ?? '')
    .split(',')
    .map((o) => o.trim())
    .filter(Boolean);
  for (const o of allowedOrigins) {
    if (o === '*' || !/^https?:\/\/[^/]+$/.test(o))
      throw new Error(
        `ALLOWED_ORIGINS entry "${o}" must be an exact origin like https://example.gov.in`,
      );
  }
  if (provider.id !== 'mock' && !allowedOrigins.length) {
    throw new Error('ALLOWED_ORIGINS is required when a real TTS provider is configured');
  }
  const adminToken = env.ADMIN_TOKEN?.trim();
  if (adminToken && adminToken.length < 24)
    throw new Error('ADMIN_TOKEN must be at least 24 characters');

  return {
    provider,
    allowedOrigins,
    maxTextLength: int(env.MAX_TEXT_LENGTH, 500, 50, 2000),
    ratePerMinute: int(env.RATE_LIMIT_PER_MIN, 60, 1, 10_000),
    cacheEntries: int(env.CACHE_ENTRIES, 500, 0, 100_000),
    eventsEnabled: env.EVENTS_ENABLED === 'true',
    adminToken: adminToken || undefined,
    basePath: (env.BASE_PATH ?? '').replace(/\/$/, ''),
    upstreamTimeoutMs: int(env.UPSTREAM_TIMEOUT_MS, 8000, 1000, 30_000),
  };
}

function required(env: Env, key: string): string {
  const v = env[key]?.trim();
  if (!v) throw new Error(`${key} is required`);
  return v;
}

function int(v: string | undefined, dflt: number, min: number, max: number): number {
  const n = v === undefined ? dflt : Number.parseInt(v, 10);
  return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : dflt;
}
