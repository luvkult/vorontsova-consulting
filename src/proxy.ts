// Next.js 16 renamed `middleware.ts` → `proxy.ts`. Edge-safe gates for protected routes.
// Heavy lifting (DB lookups) lives in route handlers, not here.

import NextAuth from "next-auth";
import { authConfig } from "@/auth.config";

export const { auth: proxy } = NextAuth(authConfig);
export default proxy;

export const config = {
  matcher: [
    "/((?!api/auth|_next|opengraph-image|twitter-image|icon|apple-icon|sitemap.xml|robots.txt|manifest.webmanifest|favicon.ico|.*\\..*).*)",
  ],
};
