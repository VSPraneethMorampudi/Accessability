import type { SynthesisRequest, TtsProvider } from './types';

/** Default region per language, used when the widget sends a bare language like 'hi'. */
export const DEFAULT_LOCALE: Record<string, string> = {
  hi: 'hi-IN',
  en: 'en-IN',
  te: 'te-IN',
  ta: 'ta-IN',
  bn: 'bn-IN',
  mr: 'mr-IN',
  gu: 'gu-IN',
  kn: 'kn-IN',
  ml: 'ml-IN',
  pa: 'pa-IN',
  ur: 'ur-IN',
  or: 'or-IN',
};

/**
 * Google Cloud Text-to-Speech. The key travels in a header (not the URL), so it can't end up
 * in access logs. Voice is left to Google's default for the language code.
 */
export function googleProvider(apiKey: string, fetchImpl: typeof fetch = fetch): TtsProvider {
  return {
    id: 'google',
    locales: [
      'hi-IN',
      'en-IN',
      'te-IN',
      'ta-IN',
      'bn-IN',
      'mr-IN',
      'gu-IN',
      'kn-IN',
      'ml-IN',
      'pa-IN',
    ],
    async synthesize(req: SynthesisRequest, signal: AbortSignal) {
      const res = await fetchImpl('https://texttospeech.googleapis.com/v1/text:synthesize', {
        method: 'POST',
        signal,
        headers: { 'Content-Type': 'application/json', 'X-Goog-Api-Key': apiKey },
        body: JSON.stringify({
          input: { text: req.text },
          voice: { languageCode: req.locale },
          audioConfig: { audioEncoding: 'MP3', speakingRate: req.rate },
        }),
      });
      if (!res.ok) throw new UpstreamError(res.status);
      const json = (await res.json()) as { audioContent?: string };
      if (!json.audioContent) throw new UpstreamError(502);
      return base64ToBytes(json.audioContent);
    },
  };
}

/**
 * Azure AI Speech neural voices. Voice names: verify against your region's voice list
 * (https://learn.microsoft.com/azure/ai-services/speech-service/language-support) before go-live.
 */
const AZURE_VOICES: Record<string, string> = {
  'hi-IN': 'hi-IN-SwaraNeural',
  'en-IN': 'en-IN-NeerjaNeural',
  'te-IN': 'te-IN-ShrutiNeural',
  'ta-IN': 'ta-IN-PallaviNeural',
  'bn-IN': 'bn-IN-TanishaaNeural',
  'mr-IN': 'mr-IN-AarohiNeural',
  'gu-IN': 'gu-IN-DhwaniNeural',
  'kn-IN': 'kn-IN-SapnaNeural',
  'ml-IN': 'ml-IN-SobhanaNeural',
};

export function azureProvider(
  key: string,
  region: string,
  fetchImpl: typeof fetch = fetch,
): TtsProvider {
  if (!/^[a-z0-9]+$/.test(region))
    throw new Error('AZURE_SPEECH_REGION must be a region id like "centralindia"');
  return {
    id: 'azure',
    locales: Object.keys(AZURE_VOICES),
    async synthesize(req, signal) {
      const pct = Math.round((req.rate - 1) * 100);
      // SSML is XML: the text MUST be escaped or a visitor could inject SSML/XML.
      const ssml =
        `<speak version="1.0" xml:lang="${req.locale}"><voice name="${AZURE_VOICES[req.locale]}">` +
        `<prosody rate="${pct >= 0 ? '+' : ''}${pct}%">${escapeXml(req.text)}</prosody></voice></speak>`;
      const res = await fetchImpl(
        `https://${region}.tts.speech.microsoft.com/cognitiveservices/v1`,
        {
          method: 'POST',
          signal,
          headers: {
            'Ocp-Apim-Subscription-Key': key,
            'Content-Type': 'application/ssml+xml',
            'X-Microsoft-OutputFormat': 'audio-24khz-48kbitrate-mono-mp3',
            'User-Agent': 'a11yw-tts-proxy',
          },
          body: ssml,
        },
      );
      if (!res.ok) throw new UpstreamError(res.status);
      return new Uint8Array(await res.arrayBuffer());
    },
  };
}

/** Deterministic fake audio for tests and local development. Never calls the network. */
export function mockProvider(): TtsProvider {
  return {
    id: 'mock',
    locales: Object.values(DEFAULT_LOCALE),
    async synthesize(req) {
      const header = [0x49, 0x44, 0x33, 0x03, 0x00]; // "ID3" tag start
      return new Uint8Array([...header, ...new TextEncoder().encode(`${req.locale}:${req.rate}`)]);
    },
  };
}

export class UpstreamError extends Error {
  constructor(public status: number) {
    super(`upstream ${status}`);
  }
}

export function escapeXml(s: string): string {
  return s.replace(
    /[<>&'"]/g,
    (c) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', "'": '&apos;', '"': '&quot;' })[c]!,
  );
}

function base64ToBytes(b64: string): Uint8Array {
  const bin = atob(b64);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}
