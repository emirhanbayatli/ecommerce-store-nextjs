import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

const PUBLIC_USER_ROUTES = new Set([
  "/user/signIn",
  "/user/signUp",
  "/user/reset-password",
  "/user/wishlist",
]);

export function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;

  if (PUBLIC_USER_ROUTES.has(pathname)) {
    return NextResponse.next();
  }

  const sessionCookie = request.cookies.get("__session")?.value;
  if (!sessionCookie) {
    const signInUrl = new URL("/user/signIn", request.url);
    signInUrl.searchParams.set("redirect", `${pathname}${search}`);
    return NextResponse.redirect(signInUrl);
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/admin/:path*", "/user/:path*"],
};
