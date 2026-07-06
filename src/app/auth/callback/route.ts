import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  const next = searchParams.get("next") ?? "/";

  if (code) {
    const supabase = await createClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);

    if (!error) {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      const role = user?.user_metadata?.role as string | undefined;

      // Redirect based on role after successful auth
      if (role === "sales_consultant") {
        return NextResponse.redirect(new URL("/apply", origin));
      }
      return NextResponse.redirect(new URL("/dashboard", origin));
    }
  }

  // Return the user to an error page with instructions
  return NextResponse.redirect(
    new URL(`/login?error=auth_callback_error`, origin),
  );
}
