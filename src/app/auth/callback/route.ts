import { createClient } from "@/utils/supabase/server";
import { NextResponse } from "next/server";

export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  const next = searchParams.get("next") || "/dashboard";

  if (code) {
    try {
      const supabase = await createClient();
      const { error } = await supabase.auth.exchangeCodeForSession(code);
      if (!error) {
        return NextResponse.redirect(`${origin}${next}`);
      }
      console.error("Session exchange error:", error.message);
      return NextResponse.redirect(`${origin}/login?error=Could not authenticate: ${encodeURIComponent(error.message)}`);
    } catch (e: any) {
      console.error("Auth callback exception:", e?.message || e);
      return NextResponse.redirect(`${origin}/login?error=Could not authenticate: ${encodeURIComponent(e?.message || e)}`);
    }
  }

  // Return the user to an error page with instructions
  return NextResponse.redirect(`${origin}/login?error=Could not authenticate: Missing authorization code`);
}


