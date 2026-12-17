import { NextResponse } from "next/server";
import { sessionCookieName, verifySession } from "./lib/session.js";

const openPaths = new Set(["/login", "/healthz", "/readyz", "/api/health", "/api/ready"]);

export async function middleware(request) {
  const { pathname } = request.nextUrl;
  if (openPaths.has(pathname)) return NextResponse.next();
  const valid = await verifySession(request.cookies.get(sessionCookieName)?.value);
  if (valid) return NextResponse.next();
  const login = request.nextUrl.clone();
  login.pathname = "/login";
  login.search = "";
  return NextResponse.redirect(login);
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
