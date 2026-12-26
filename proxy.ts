import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { auth } from "@/lib/auth";

/**
 * RBAC optimistic check (Next.js 16: `proxy`, bukan `middleware`).
 * Pengecekan aman (secure) tetap dilakukan di DAL dekat sumber data.
 */
export default async function proxy(request: NextRequest) {
  const session = await auth();
  const { pathname } = request.nextUrl;

  const isAdminArea = pathname.startsWith("/admin");
  const isPortalArea = pathname.startsWith("/portal");

  if (!session?.user) {
    if (isAdminArea || isPortalArea) {
      const loginUrl = new URL("/login", request.nextUrl);
      loginUrl.searchParams.set("callbackUrl", pathname);
      // Bawa penanda agar halaman login menampilkan pesan (tidak pernah senyap).
      loginUrl.searchParams.set("error", "SessionMissing");
      return NextResponse.redirect(loginUrl);
    }
    return NextResponse.next();
  }

  const role = session.user.role;

  if (pathname === "/" || pathname === "/login") {
    return NextResponse.redirect(new URL(role === "ADMIN" ? "/admin" : "/portal", request.nextUrl));
  }

  if (isAdminArea && role !== "ADMIN") {
    return NextResponse.redirect(new URL("/portal", request.nextUrl));
  }

  if (isPortalArea && role !== "NASABAH") {
    return NextResponse.redirect(new URL("/admin", request.nextUrl));
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!api|_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)"],
};