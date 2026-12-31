export interface SynthesisRequest {
  text: string;
  /** Full BCP 47 tag the provider understands, e.g. 'hi-IN'. */
  locale: string;
  /** Speaking rate, 0.5–2. */
  rate: number;
}

export interface TtsProvider {
  readonly id: string;
  /** Locales this provider can voice. Requests for anything else get 422. */
  readonly locales: readonly string[];
  synthesize(req: SynthesisRequest, signal: AbortSignal): Promise<Uint8Array>;
}

export interface ProxyOptions {
  provider: TtsProvider;
  /** Exact origins allowed to call the API, e.g. ['https://portal.example.gov.in']. */
  allowedOrigins: string[];
  maxTextLength: number;
  ratePerMinute: number;
  cacheEntries: number;
  eventsEnabled: boolean;
  /** Bearer token for GET /v1/stats. If unset, the stats route doesn't exist. */
  adminToken?: string;
  /** Path prefix when mounted under a sub-path, e.g. '/a11yw-api'. */
  basePath: string;
  upstreamTimeoutMs: number;
  now?: () => number;
  log?: (line: Record<string, unknown>) => void;
}

export interface ClientInfo {
  /** Used only as an in-memory rate-limit key; never logged or stored. */
  ip: string;
}
