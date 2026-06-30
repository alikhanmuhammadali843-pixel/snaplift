import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { verifyToken } from "@/lib/admin-auth";

const PUBLIC_ADMIN_APIS = ["/api/admin/login", "/api/admin/logout", "/api/admin/email"];

export async function proxy(request: NextRequest) {
  const { pathname, origin } = request.nextUrl;
  const response = NextResponse.next();

  // Noindex admin pages
  if (pathname.startsWith("/admin/") || pathname.startsWith("/api/admin/")) {
    response.headers.set("X-Robots-Tag", "noindex");
  }

  // CSRF protection for admin API mutating requests
  if (
    pathname.startsWith("/api/admin/") &&
    ["POST", "PUT", "PATCH", "DELETE"].includes(request.method)
  ) {
    const originHeader = request.headers.get("origin");
    const refererHeader = request.headers.get("referer");
    if (originHeader) {
      try {
        const allowedOrigins = [origin, process.env.NEXT_PUBLIC_SITE_URL].filter(Boolean);
        const parsed = new URL(originHeader);
        if (!allowedOrigins.some((o) => o && parsed.origin === new URL(o).origin)) {
          return new NextResponse(JSON.stringify({ success: false, message: "Forbidden" }), {
            status: 403, headers: { "Content-Type": "application/json" },
          });
        }
      } catch {
        return new NextResponse(JSON.stringify({ success: false, message: "Forbidden" }), {
          status: 403, headers: { "Content-Type": "application/json" },
        });
      }
    } else if (refererHeader) {
      try {
        const allowedOrigins = [origin, process.env.NEXT_PUBLIC_SITE_URL].filter(Boolean);
        const parsed = new URL(refererHeader);
        if (!allowedOrigins.some((o) => o && parsed.origin === new URL(o).origin)) {
          return new NextResponse(JSON.stringify({ success: false, message: "Forbidden" }), {
            status: 403, headers: { "Content-Type": "application/json" },
          });
        }
      } catch {
        return new NextResponse(JSON.stringify({ success: false, message: "Forbidden" }), {
          status: 403, headers: { "Content-Type": "application/json" },
        });
      }
    }
  }

  const token = request.cookies.get("admin_session")?.value;
  const isValid = token ? await verifyToken(token) : null;

  // Admin page protection
  if (pathname.startsWith("/admin/") && !pathname.startsWith("/admin/login")) {
    if (!isValid) {
      const loginUrl = new URL("/admin/login", origin);
      loginUrl.searchParams.set("redirect", pathname);
      return NextResponse.redirect(loginUrl);
    }
    return response;
  }

  // Admin API protection (except auth endpoints)
  if (pathname.startsWith("/api/admin/") && !PUBLIC_ADMIN_APIS.includes(pathname)) {
    if (!isValid) {
      return new NextResponse(JSON.stringify({ success: false, message: "Unauthorized" }), {
        status: 401, headers: { "Content-Type": "application/json" },
      });
    }
    return response;
  }

  return response;
}

export const config = {
  matcher: "/((?!_next|favicon.ico|myimage.png|.*\\.svg$).*)",
};
