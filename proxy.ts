import { NextResponse, type NextRequest } from "next/server";
import { getSessionCookie } from "better-auth/cookies";

/**
 * Chequeo OPTIMISTA: solo mira si existe la cookie de sesión para evitar
 * renderizar /admin a quien claramente no ha iniciado sesión.
 * La autorización real (sesión válida + ADMIN_EMAIL) ocurre en el servidor
 * con requireAdmin(), en cada página y cada Server Action.
 */
export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  if (pathname === "/admin/login") return NextResponse.next();

  if (!getSessionCookie(request)) {
    return NextResponse.redirect(new URL("/admin/login", request.url));
  }
  return NextResponse.next();
}

export const config = {
  matcher: ["/admin/:path*"],
};
