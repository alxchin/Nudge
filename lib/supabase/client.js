import { createBrowserClient } from "@supabase/ssr";
import { SUPABASE_URL, SUPABASE_KEY, authEnabled } from "./config";

let client = null;

// One shared browser client. It keeps the session in cookies, so the API
// route can see who's signed in.
export function getSupabase() {
  if (!authEnabled) return null;
  client ??= createBrowserClient(SUPABASE_URL, SUPABASE_KEY);
  return client;
}

export async function signInWithGoogle() {
  const supabase = getSupabase();
  if (!supabase) return;
  await supabase.auth.signInWithOAuth({
    provider: "google",
    options: { redirectTo: `${window.location.origin}/auth/callback?next=/write` },
  });
}

export async function signOut() {
  await getSupabase()?.auth.signOut();
}
