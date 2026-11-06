import { NextResponse } from "next/server";
import { createSupabaseServer } from "@/lib/supabase/server";
import { authEnabled } from "@/lib/supabase/config";

// Google sends people back here after they sign in. Swap the one-time code
// for a session cookie, then continue to the notebook.
export async function GET(request) {
  const url = new URL(request.url);
  const code = url.searchParams.get("code");
  const next = url.searchParams.get("next") ?? "/write";
  // Only ever redirect within this site.
  const target = next.startsWith("/") && !next.startsWith("//") ? next : "/write";

  if (authEnabled && code) {
    const supabase = await createSupabaseServer();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) return NextResponse.redirect(new URL(target, url.origin));
    console.error("[auth] sign-in failed:", error.message);
  }
  return NextResponse.redirect(new URL("/write?signin=failed", url.origin));
}
