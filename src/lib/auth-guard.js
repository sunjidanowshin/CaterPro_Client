import "server-only";

import { cache } from "react";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { getAuth } from "@/lib/auth";
import { getDashboardPath, normalizeRole } from "@/lib/validation";

function isAuthConfigured() {
  return Boolean(process.env.MONGODB_URI && process.env.BETTER_AUTH_SECRET);
}

export const getServerSession = cache(async () => {
  if (!isAuthConfigured()) {
    return null;
  }

  try {
    const requestHeaders = await headers();
    const session = await getAuth().api.getSession({
      headers: requestHeaders,
    });
    return session || null;
  } catch (error) {
    console.error("Failed to get server session:", error);
    return null;
  }
});

export async function requireUser() {
  const session = await getServerSession();

  if (!session?.user) {
    redirect("/login");
  }

  return session;
}

export async function requireRole(requiredRole) {
  const session = await requireUser();

  if (normalizeRole(session.user.role) !== requiredRole) {
    redirect("/unauthorized");
  }

  return session;
}

export async function redirectIfAuthenticated() {
  const session = await getServerSession();

  if (session?.user) {
    redirect(getDashboardPath(session.user.role));
  }
}
