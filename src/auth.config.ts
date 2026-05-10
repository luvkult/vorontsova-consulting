import type { NextAuthConfig } from "next-auth";

// Shared config — usable in proxy.ts (Edge runtime) which can't import Prisma.
// Heavy logic (PrismaAdapter, providers requiring DB) lives in src/auth.ts.
export const authConfig = {
  pages: {
    signIn: "/sign-in",
    verifyRequest: "/sign-in?check-email=1",
    error: "/sign-in",
  },
  session: {
    strategy: "jwt",
    maxAge: 30 * 24 * 60 * 60, // 30 days
    updateAge: 24 * 60 * 60, // refresh JWT every 24h
  },
  providers: [], // populated in src/auth.ts
  callbacks: {
    async authorized({ auth, request: { nextUrl } }) {
      const isLogged = !!auth?.user;
      const role = (auth?.user as { role?: string } | undefined)?.role;
      const path = nextUrl.pathname;

      const isAdminArea = path.startsWith("/admin");
      const isCuratorArea = path.startsWith("/curator");
      const isAccountArea = path.startsWith("/account") || path.startsWith("/learn");

      if (isAdminArea) return isLogged && role === "ADMIN";
      if (isCuratorArea) return isLogged && (role === "CURATOR" || role === "ADMIN");
      if (isAccountArea) return isLogged;
      return true;
    },
    async jwt({ token, user, trigger, session }) {
      if (user) {
        token.role = (user as { role?: string }).role;
        token.uid = user.id;
        token.picture = user.image ?? null;
        token.name = user.name ?? null;
      }
      if (trigger === "update" && session) {
        if ("name" in session) token.name = (session as { name?: string }).name ?? token.name;
        if ("image" in session) token.picture = (session as { image?: string | null }).image ?? null;
      }
      return token;
    },
    async session({ session, token }) {
      if (session.user) {
        (session.user as { id?: string }).id = token.uid as string;
        (session.user as { role?: string }).role = token.role as string;
        if (token.name) session.user.name = token.name as string;
        if (token.picture !== undefined) session.user.image = token.picture as string | null;
      }
      return session;
    },
  },
} satisfies NextAuthConfig;
