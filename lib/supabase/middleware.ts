import { createServerClient, type CookieOptions } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import type { UserRole } from "@/types/db";

const ROLE_COOKIE = "f2o_role_cache";

function getHomePath(role: UserRole): string {
  if (role === "admin") return "/admin/orders";
  if (role === "employee") return "/employee/orders";
  return "/dashboard";
}

function normalizeRole(raw: unknown): UserRole {
  if (raw === "admin") return "admin";
  if (raw === "employee") return "employee";
  return "buyer";
}

export async function updateSession(request: NextRequest) {
  const pathname = request.nextUrl.pathname;

  // API routes handle their own auth/cron authorization and should never be HTML-redirected
  if (pathname.startsWith("/api/")) {
    return NextResponse.next({ request });
  }

  let supabaseResponse = NextResponse.next({
    request,
  });

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(
          cookiesToSet: { name: string; value: string; options?: CookieOptions }[]
        ) {
          cookiesToSet.forEach(({ name, value }) =>
            request.cookies.set(name, value)
          );
          supabaseResponse = NextResponse.next({
            request,
          });
          cookiesToSet.forEach(({ name, value, options }) =>
            supabaseResponse.cookies.set(name, value, options)
          );
        },
      },
    }
  );

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    if (request.cookies.get(ROLE_COOKIE)) {
      supabaseResponse.cookies.delete(ROLE_COOKIE);
    }
    if (pathname !== "/login") {
      const url = request.nextUrl.clone();
      url.pathname = "/login";
      return NextResponse.redirect(url);
    }
    return supabaseResponse;
  }

  // Check short-lived role cookie matching this user.id to avoid an extra DB query on every refresh
  let role: UserRole | null = null;
  const cached = request.cookies.get(ROLE_COOKIE)?.value;
  if (cached) {
    const [cachedUid, cachedRole] = cached.split(":");
    if (
      cachedUid === user.id &&
      (cachedRole === "admin" ||
        cachedRole === "employee" ||
        cachedRole === "buyer")
    ) {
      role = cachedRole;
    }
  }

  if (!role) {
    const { data: profile } = await supabase
      .from("profiles")
      .select("role")
      .eq("id", user.id)
      .maybeSingle();

    role = normalizeRole(profile?.role);
    supabaseResponse.cookies.set(ROLE_COOKIE, `${user.id}:${role}`, {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 5, // 5 minutes
    });
  }

  const homePath = getHomePath(role);

  if (pathname === "/login" || pathname === "/") {
    const url = request.nextUrl.clone();
    url.pathname = homePath;
    return NextResponse.redirect(url);
  }

  if (pathname.startsWith("/admin") && role !== "admin") {
    const url = request.nextUrl.clone();
    url.pathname = homePath;
    return NextResponse.redirect(url);
  }

  if (pathname.startsWith("/employee") && role !== "employee") {
    const url = request.nextUrl.clone();
    url.pathname = homePath;
    return NextResponse.redirect(url);
  }

  if (pathname.startsWith("/dashboard") && role !== "buyer") {
    const url = request.nextUrl.clone();
    url.pathname = homePath;
    return NextResponse.redirect(url);
  }

  return supabaseResponse;
}
