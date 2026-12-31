/**
 * Cloudflare Worker entry. Secrets (GOOGLE_TTS_API_KEY / AZURE_SPEECH_KEY / ADMIN_TOKEN) are set
 * with `wrangler secret put`, never in wrangler.toml. Rate limiting here is per isolate: add a
 * Cloudflare rate-limiting rule on the route as well.
 */
import { optionsFromEnv } from './config';
import type { Env } from './config';
import { createHandler } from './handler';
import type { Handler } from './handler';

let handler: Handler | null = null;

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    handler ??= createHandler(optionsFromEnv(env));
    const ip = request.headers.get('CF-Connecting-IP') ?? 'unknown';
    return handler(request, { ip });
  },
};
