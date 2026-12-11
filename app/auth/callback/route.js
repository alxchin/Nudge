import { NextResponse } from "next/server";
import { createSupabaseServer } from "@/lib/supabase/server";
import { authEnabled } from "@/lib/supabase/config";

// Google sends people back here after they sign in. Swap the one-time code
// for a session cookie, then continue to the notebook.
export async function GET(request) {
  const url = new URL(request.url);
  const code = url.searchParams.get("code");
  // Only ever redirect within this site. Resolve `next` the way the browser
  // will and check it still lands here: string checks miss "/\evil.com".
  let target = new URL("/write", url.origin);
  try {
    const next = new URL(url.searchParams.get("next") ?? "/write", url.origin);
    if (next.origin === url.origin) target = next;
  } catch {
    // Not a URL; keep the default.
  }

  if (authEnabled && code) {
    const supabase = await createSupabaseServer();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) return NextResponse.redirect(target);
    console.error("[auth] sign-in failed:", error.message);
  }
  return NextResponse.redirect(new URL("/write?signin=failed", url.origin));
}
