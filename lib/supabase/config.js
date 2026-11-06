// Accounts turn on once both Supabase values are set. Until then Nudge runs
// in local mode: notes stay in the browser and the AI is open to everyone.
export const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL;
export const SUPABASE_KEY = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

export const authEnabled = Boolean(SUPABASE_URL && SUPABASE_KEY);
