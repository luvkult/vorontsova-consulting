import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";
import { PrismaAdapter } from "@auth/prisma-adapter";
import bcrypt from "bcryptjs";
import { z } from "zod";

import { prisma } from "@/lib/db";
import { authConfig } from "@/auth.config";

// Anti-timing dummy hash — compared on missing user to keep response time constant.
const DUMMY_HASH = "$2b$12$abcdefghijklmnopqrstuvCRdummyhashvalue123456789012345678901";

// 5 wrong passwords in a 15-min window lock the account for 15 min.
const MAX_FAILED = 5;
const LOCKOUT_MS = 15 * 60 * 1000;

const credentialsSchema = z.object({
  email: z.string().email(),
  // Min 1 here — sign-up enforces the stronger policy. Existing users with shorter
  // legacy passwords (none yet, but reserved) shouldn't be locked out by sign-in.
  password: z.string().min(1),
});

export const { handlers, auth, signIn, signOut } = NextAuth({
  ...authConfig,
  adapter: PrismaAdapter(prisma),
  providers: [
    Credentials({
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Пароль", type: "password" },
      },
      async authorize(creds) {
        const parsed = credentialsSchema.safeParse(creds);
        if (!parsed.success) return null;

        const { email, password } = parsed.data;
        const user = await prisma.user.findUnique({ where: { email } });

        // Anti-timing: always run bcrypt to keep response duration constant.
        const hashToCompare = user?.passwordHash ?? DUMMY_HASH;
        const ok = await bcrypt.compare(password, hashToCompare);

        if (!user || !user.passwordHash) return null;
        if (!user.isActive) throw new Error("ACCOUNT_DEACTIVATED");
        if (user.lockedUntil && user.lockedUntil > new Date()) {
          throw new Error("ACCOUNT_LOCKED");
        }

        if (!ok) {
          const next = user.failedSignInCount + 1;
          await prisma.user.update({
            where: { id: user.id },
            data: {
              failedSignInCount: next,
              lockedUntil: next >= MAX_FAILED ? new Date(Date.now() + LOCKOUT_MS) : null,
            },
          });
          if (next >= MAX_FAILED) throw new Error("ACCOUNT_LOCKED");
          return null;
        }

        if (user.failedSignInCount > 0 || user.lockedUntil) {
          await prisma.user.update({
            where: { id: user.id },
            data: { failedSignInCount: 0, lockedUntil: null },
          });
        }

        return {
          id: user.id,
          email: user.email,
          name: user.name,
          image: user.image,
          role: user.role,
        };
      },
    }),
  ],
});
