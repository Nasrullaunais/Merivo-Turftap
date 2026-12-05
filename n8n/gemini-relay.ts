// Passes n8n's Gemini calls on to Google, asking Gemini to think less (docs/adr/0014-gemini-relay.md).
// The API key travels in each call's own headers, so the relay holds no secrets.
const GOOGLE_URL = "https://generativelanguage.googleapis.com";
const THINKING_LEVEL = "low";
const PORT = 8790;
const SLOWEST_GEMINI_REPLY_SECONDS = 120;
const ANSWER_CALL = /:(stream)?generateContent$/i;

type GeminiCall = { generationConfig?: { thinkingConfig?: object } };

function thinkingLess(body: string): string {
  const call = JSON.parse(body) as GeminiCall;
  const config = call.generationConfig ?? {};
  call.generationConfig = {
    ...config,
    thinkingConfig: { ...config.thinkingConfig, thinkingLevel: THINKING_LEVEL },
  };
  return JSON.stringify(call);
}

// Bun's fetch unzips Google's reply but keeps its size and "gzip" headers, which no longer fit it.
function plainReplyHeaders(google: Response): Headers {
  const headers = new Headers(google.headers);
  for (const name of ["content-encoding", "content-length", "transfer-encoding"])
    headers.delete(name);
  return headers;
}

Bun.serve({
  port: PORT,
  idleTimeout: SLOWEST_GEMINI_REPLY_SECONDS,
  async fetch(request) {
    const url = new URL(request.url);
    const headers = new Headers(request.headers);
    headers.delete("host");

    let body = request.body ? await request.text() : undefined;
    if (body && ANSWER_CALL.test(url.pathname)) body = thinkingLess(body);

    const google = await fetch(GOOGLE_URL + url.pathname + url.search, {
      method: request.method,
      headers,
      body,
    });
    return new Response(google.body, { status: google.status, headers: plainReplyHeaders(google) });
  },
});
