// Browser-side wrapper for /api/nudge.

const MESSAGES = {
  auth: "Sign in with Google and Nudge will read along as you write.",
  limit: "You've used today's nudges. They refresh tomorrow.",
  quota: "Nudge's free AI allowance is used up for today. Try again tomorrow.",
  busy: "Nudge is busy right now. Try again in a moment.",
  config: "Nudge isn't fully set up on the server yet.",
  offline: "You're offline. Nudge will read along when you're back.",
};

export class NudgeError extends Error {
  constructor(code) {
    super(MESSAGES[code] ?? MESSAGES.busy);
    this.code = code;
  }
}

export function nudgeMessage(code) {
  return MESSAGES[code] ?? MESSAGES.busy;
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
