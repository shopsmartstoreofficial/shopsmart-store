import { NextRequest, NextResponse } from "next/server";
export function middleware(req: NextRequest) {
  const pass = process.env.ADMIN_PASSWORD;
  if (pass && req.headers.get("authorization") === "Basic " + btoa(`admin:${pass}`)) return NextResponse.next();
  return new NextResponse("Login required", { status: 401, headers: { "www-authenticate": "Basic" } });
}
export const config = { matcher: ["/admin/:path*", "/reseller/:path*"] };
