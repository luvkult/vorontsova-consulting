import { redirect } from "next/navigation";
import { auth } from "@/auth";

// Resolve the current session in Server Components / Server Actions.
export async function getSession() {
  return auth();
}

// Throws redirect to /sign-in if not authenticated; returns the session otherwise.
export async function requireAuth(returnTo?: string) {
  const session = await auth();
  if (!session?.user) {
    const url = returnTo ? `/sign-in?next=${encodeURIComponent(returnTo)}` : "/sign-in";
    redirect(url);
  }
  return session;
}

export async function requireAdmin() {
  const session = await requireAuth();
  if ((session.user as { role?: string }).role !== "ADMIN") {
    redirect("/");
  }
  return session;
}

export async function requireCuratorOrAdmin() {
  const session = await requireAuth();
  const role = (session.user as { role?: string }).role;
  if (role !== "CURATOR" && role !== "ADMIN") {
    redirect("/");
  }
  return session;
}
