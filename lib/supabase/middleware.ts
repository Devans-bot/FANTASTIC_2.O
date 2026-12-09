import { createServerClient, type CookieOptions } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import type { UserRole } from "@/types/db";

const ROLE_COOKIE = "f2o_role_cache";

export async function updateSession(request: NextRequest) {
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

  const pathname = request.nextUrl.pathname;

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
      (cachedRole === "admin" || cachedRole === "buyer")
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

    role = profile?.role === "admin" ? "admin" : "buyer";
    supabaseResponse.cookies.set(ROLE_COOKIE, `${user.id}:${role}`, {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 5, // 5 minutes
    });
  }

  const homePath = role === "admin" ? "/admin/orders" : "/dashboard";

  if (pathname === "/login" || pathname === "/") {
    const url = request.nextUrl.clone();
    url.pathname = homePath;
    return NextResponse.redirect(url);
  }

  if (pathname.startsWith("/admin") && role !== "admin") {
    const url = request.nextUrl.clone();
    url.pathname = "/dashboard";
    return NextResponse.redirect(url);
  }

  if (pathname.startsWith("/dashboard") && role === "admin") {
    const url = request.nextUrl.clone();
    url.pathname = "/admin/orders";
    return NextResponse.redirect(url);
  }

  return supabaseResponse;
}
