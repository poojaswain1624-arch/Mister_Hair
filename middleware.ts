import { NextResponse, type NextFetchEvent, type NextRequest } from "next/server";

function cleanEnv(raw?: string): string {
  if (!raw) return "";
  let val = raw.trim();
  if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
    val = val.slice(1, -1).trim();
  }
  return val;
}

const STATIC_CORE_ROUTES = new Set([
  "/",
  "/treatments",
  "/doctors",
  "/clinics",
  "/pricing",
  "/results",
  "/blog",
  "/contact",
  "/privacy-policy",
  "/robots.txt",
  "/sitemap.xml",
  "/llms.txt",
]);

export async function middleware(request: NextRequest, event: NextFetchEvent) {
  const { pathname } = request.nextUrl;

  if (
    STATIC_CORE_ROUTES.has(pathname) ||
    pathname.startsWith("/admin") ||
    pathname.startsWith("/api") ||
    pathname.startsWith("/_next") ||
    pathname.startsWith("/assets") ||
    /\.[a-z0-9]{1,8}$/i.test(pathname)
  ) {
    return NextResponse.next();
  }

  const supabaseUrl = cleanEnv(process.env.SUPABASE_URL).replace(/\/$/, "");
  const serviceKey = cleanEnv(process.env.SUPABASE_SERVICE_ROLE_KEY);
  if (!supabaseUrl || !serviceKey) {
    return NextResponse.next();
  }

  const normalized = pathname.length > 1 && pathname.endsWith("/")
    ? pathname.slice(0, -1)
    : pathname;

  try {
    const endpoint =
      `${supabaseUrl}/rest/v1/Redirect` +
      `?fromPath=eq.${encodeURIComponent(normalized)}` +
      `&isActive=is.true` +
      `&select=id,toPath,statusCode,hitCount` +
      `&limit=1`;

    const res = await fetch(endpoint, {
      headers: {
        apikey: serviceKey,
        Authorization: `Bearer ${serviceKey}`,
      },
      signal: AbortSignal.timeout(2500),
      cache: "no-store",
    });

    if (!res.ok) return NextResponse.next();

    const rows = (await res.json()) as {
      id: string;
      toPath: string;
      statusCode: number;
      hitCount: number;
    }[];
    const match = rows?.[0];
    if (!match?.toPath) {
      return NextResponse.next();
    }

    // Increment hit count reliably in background via NextFetchEvent.waitUntil
    event.waitUntil(
      fetch(`${supabaseUrl}/rest/v1/Redirect?id=eq.${encodeURIComponent(match.id)}`, {
        method: "PATCH",
        headers: {
          apikey: serviceKey,
          Authorization: `Bearer ${serviceKey}`,
          "Content-Type": "application/json",
          Prefer: "return=minimal",
        },
        body: JSON.stringify({
          hitCount: (match.hitCount || 0) + 1,
          lastHitAt: new Date().toISOString(),
        }),
        signal: AbortSignal.timeout(1500),
      }).catch(() => {})
    );

    const target =
      match.toPath.startsWith("http://") || match.toPath.startsWith("https://")
        ? match.toPath
        : new URL(match.toPath, request.url);

    return NextResponse.redirect(target, match.statusCode === 302 ? 302 : 301);
  } catch {
    return NextResponse.next();
  }
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
