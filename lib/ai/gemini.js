// Server-only Gemini client. The key comes from GEMINI_API_KEY and never
// reaches the browser.
//
// Models are tried in order. Each has its own free-tier quota, so falling
// back on "busy" (503) or "quota" (429) both keeps latency low and stretches
// the free allowance.

const API = "https://generativelanguage.googleapis.com/v1beta/models";
const DEFAULT_MODELS = [
  "gemini-flash-lite-latest",
  "gemini-3.1-flash-lite",
  "gemini-3.5-flash-lite",
  "gemini-flash-latest",
];
const TIMEOUT_MS = 12000;

export class AIError extends Error {
  constructor(kind, message) {
    super(message);
    this.kind = kind; // "limit" | "busy" | "config" | "error"
  }
}

function models() {
  const custom = process.env.GEMINI_MODEL?.trim();
  return custom ? [custom, ...DEFAULT_MODELS.filter((m) => m !== custom)] : DEFAULT_MODELS;
}

async function callModel(model, body, key) {
  const res = await fetch(`${API}/${model}:generateContent`, {
    method: "POST",
    headers: { "Content-Type": "application/json", "x-goog-api-key": key },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });

  if (res.status === 429) throw new AIError("limit", `${model}: quota reached`);
  if (res.status === 503 || res.status === 500) throw new AIError("busy", `${model}: busy`);
  if (res.status === 404) throw new AIError("busy", `${model}: not available`);
  if (!res.ok) throw new AIError("error", `${model}: HTTP ${res.status}`);

  const data = await res.json();
  const text = data.candidates?.[0]?.content?.parts?.map((p) => p.text ?? "").join("");
  if (!text) throw new AIError("error", `${model}: empty response`);
  return JSON.parse(text);
}

/**
 * Ask Gemini for a JSON object matching `schema`.
 * Throws AIError with kind "limit" only if every model is out of quota.
 */
export async function generateJSON({ system, prompt, schema, temperature = 0.6 }) {
  const key = process.env.GEMINI_API_KEY?.trim();
  if (!key) throw new AIError("config", "GEMINI_API_KEY is not set");

  const body = {
    systemInstruction: { parts: [{ text: system }] },
    contents: [{ role: "user", parts: [{ text: prompt }] }],
    generationConfig: {
      responseMimeType: "application/json",
      responseSchema: schema,
      temperature,
      maxOutputTokens: 1200,
    },
  };

  let sawOnlyLimits = true;
  let lastError;
  for (const model of models()) {
    try {
      return await callModel(model, body, key);
    } catch (err) {
      console.warn(`[nudge] ${model} failed: ${err.message}`);
      lastError = err;
      if (err.kind !== "limit") sawOnlyLimits = false;
      if (err.name === "TimeoutError") sawOnlyLimits = false;
    }
  }
  if (sawOnlyLimits) throw new AIError("limit", "All models are out of quota");
  throw lastError instanceof AIError ? new AIError("busy", lastError.message) : new AIError("error", String(lastError));
}
