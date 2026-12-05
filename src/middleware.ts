import { createServerClient } from "@supabase/ssr";
import { type NextRequest, NextResponse } from "next/server";

/**
 * Refreshes the Supabase session cookie on every request so server
 * components always see a current session without a client-side round
 * trip. This does NOT gate any route — public content stays public;
 * anonymous visitors are never redirected here. Route-level auth (e.g.
 * profile editing) is enforced where that action happens, backed by RLS.
 */
/** /explore/<slug> and /builds/<slug> moved to /<slug> (308). The old
 *  trail page, /<slug>?view=trail or /explore/<slug>?view=trail, goes to
 *  /<slug>#trail, which opens the canvas. Files under /builds/<slug>/ (log
 *  photos in public/) are left alone. */
function movedContent(request: NextRequest): NextResponse | null {
  const top = /^\/([^/.]+)\/?$/.exec(request.nextUrl.pathname);
  if (top && request.nextUrl.searchParams.get("view") === "trail") {
    const url = request.nextUrl.clone();
    url.pathname = `/${top[1]}`;
    url.searchParams.delete("view");
    url.hash = "trail";
    return NextResponse.redirect(url, 308);
  }
  const m = /^\/(explore|builds)\/([^/.]+)\/?$/.exec(request.nextUrl.pathname);
  if (!m) return null;
  const url = request.nextUrl.clone();
  const trail = m[1] === "explore" && url.searchParams.get("view") === "trail";
  url.pathname = `/${m[2]}`;
  url.searchParams.delete("view");
  if (trail) url.hash = "trail";
  return NextResponse.redirect(url, 308);
}

export async function middleware(request: NextRequest) {
  const moved = movedContent(request);
  if (moved) return moved;

  let supabaseResponse = NextResponse.next({ request });

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
          supabaseResponse = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) =>
            supabaseResponse.cookies.set(name, value, options)
          );
        },
      },
    }
  );

  // Do not add logic between createServerClient and getUser() — this
  // call is what actually refreshes an expiring session token.
  await supabase.auth.getUser();

  return supabaseResponse;
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)",
  ],
};
