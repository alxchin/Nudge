// Browser-side wrapper for /api/nudge.

const MESSAGES = {
  limit: "Demo limit reached for today. Come back tomorrow.",
  busy: "Nudge is busy right now. Try again in a moment.",
  config: "Nudge isn't set up yet (missing API key on the server).",
  offline: "You're offline. Nudge will read along when you're back.",
};

export class NudgeError extends Error {
  constructor(code) {
    super(MESSAGES[code] ?? MESSAGES.busy);
    this.code = code;
  }
}

export async function askNudge(payload) {
  let res;
  try {
    res = await fetch("/api/nudge", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
  } catch {
    throw new NudgeError("offline");
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new NudgeError(data.error ?? "busy");
  return data;
}
