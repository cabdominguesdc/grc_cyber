import { NextRequest, NextResponse } from "next/server"

export default function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl

  // Public routes — always allow
  if (
    pathname.startsWith("/api/") ||
    pathname.startsWith("/login") ||
    pathname === "/"
  ) {
    return NextResponse.next()
  }

  // Protected routes under /dashboard/
  if (pathname.startsWith("/dashboard")) {
    const isLoggedIn =
      req.cookies.has("authjs.session-token") ||
      req.cookies.has("__Secure-authjs.session-token")

    if (!isLoggedIn) {
      return NextResponse.redirect(new URL("/login", req.url))
    }
  }

  return NextResponse.next()
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
}
