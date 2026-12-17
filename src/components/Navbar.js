"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { authClient } from "@/lib/auth-client";
import { getDashboardPath, getRoleLabel } from "@/lib/validation";

const NAV_LINKS = [
  { href: "/", label: "Home" },
  { href: "/catering-services", label: "Catering Services" },
  { href: "/about", label: "About Us" },
  { href: "/contact", label: "Contact" },
];

function getInitials(name) {
  if (!name) {
    return "CP";
  }

  const parts = name.trim().split(/\s+/).filter(Boolean);

  if (parts.length === 0) {
    return "CP";
  }

  if (parts.length === 1) {
    return parts[0].slice(0, 2).toUpperCase();
  }

  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

function isLinkActive(pathname, href) {
  if (href === "/") {
    return pathname === "/";
  }

  return pathname === href || pathname.startsWith(`${href}/`);
}

export default function Navbar() {
  const pathname = usePathname();
  const router = useRouter();
  const { data: session, isPending } = authClient.useSession();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);

  const user = session?.user;
  const dashboardPath = user ? getDashboardPath(user.role) : "/dashboard";

  async function handleSignOut() {
    if (signingOut) {
      return;
    }

    setSigningOut(true);

    try {
      const { error } = await authClient.signOut();

      if (error) {
        toast.error(error.message || "Could not log out. Please try again.");
        return;
      }

      setMobileOpen(false);
      toast.success("You have been logged out.");
      router.push("/");
      router.refresh();
    } catch {
      toast.error("Could not log out. Please try again.");
    } finally {
      setSigningOut(false);
    }
  }

  return (
    <header className="sticky top-0 z-40 border-b border-base-300/80 bg-base-100/90 backdrop-blur">
      <div className="navbar mx-auto min-h-16 w-full max-w-6xl px-4 sm:px-6">
        <div className="navbar-start gap-1">
          <button
            type="button"
            className="btn btn-ghost btn-square btn-sm lg:hidden"
            aria-label={mobileOpen ? "Close navigation menu" : "Open navigation menu"}
            aria-expanded={mobileOpen}
            aria-controls="mobile-navigation"
            onClick={() => setMobileOpen((open) => !open)}
          >
            {mobileOpen ? (
              <svg
                xmlns="http://www.w3.org/2000/svg"
                fill="none"
                viewBox="0 0 24 24"
                strokeWidth="1.8"
                stroke="currentColor"
                className="h-5 w-5"
                aria-hidden="true"
              >
                <path strokeLinecap="round" strokeLinejoin="round" d="M6 6l12 12M18 6L6 18" />
              </svg>
            ) : (
              <svg
                xmlns="http://www.w3.org/2000/svg"
                fill="none"
                viewBox="0 0 24 24"
                strokeWidth="1.8"
                stroke="currentColor"
                className="h-5 w-5"
                aria-hidden="true"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M4 6h16M4 12h16M4 18h16"
                />
              </svg>
            )}
          </button>

          <Link
            href="/"
            className="flex items-center gap-2"
            onClick={() => setMobileOpen(false)}
          >
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary text-sm font-bold text-primary-content shadow-sm">
              CP
            </span>
            <span className="font-serif text-xl font-semibold tracking-tight text-primary">
              CaterPro
            </span>
          </Link>
        </div>

        <nav
          className="navbar-center hidden items-center gap-1 lg:flex"
          aria-label="Main navigation"
        >
          {NAV_LINKS.map((link) => {
            const active = isLinkActive(pathname, link.href);

            return (
              <Link
                key={link.href}
                href={link.href}
                aria-current={active ? "page" : undefined}
                className={`rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
                  active
                    ? "bg-primary/10 text-primary"
                    : "text-base-content/75 hover:bg-base-200 hover:text-primary"
                }`}
              >
                {link.label}
              </Link>
            );
          })}
        </nav>

        <div className="navbar-end gap-2">
          <div className="hidden items-center gap-2 lg:flex">
            {isPending ? (
              <span
                className="loading loading-spinner loading-sm text-primary"
                aria-label="Checking your session"
              />
            ) : user ? (
              <div className="dropdown dropdown-end">
                <div
                  tabIndex={0}
                  role="button"
                  aria-label="Open account menu"
                  className="btn btn-ghost btn-circle avatar"
                >
                  <div className="w-9 rounded-full ring-2 ring-secondary ring-offset-2 ring-offset-base-100">
                    {user.image ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={user.image} alt={user.name || "Account avatar"} />
                    ) : (
                      <span className="flex h-full w-full items-center justify-center bg-primary text-sm font-semibold text-primary-content">
                        {getInitials(user.name)}
                      </span>
                    )}
                  </div>
                </div>

                <ul
                  tabIndex={0}
                  className="menu dropdown-content z-50 mt-3 w-64 rounded-box border border-base-300 bg-base-100 p-2 shadow-xl"
                >
                  <li className="menu-title">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-base-content">
                        {user.name}
                      </p>
                      <p className="truncate text-xs font-normal text-base-content/60">
                        {user.email}
                      </p>
                      <span className="badge badge-secondary badge-xs mt-2 border-none font-medium uppercase tracking-wide">
                        {getRoleLabel(user.role)}
                      </span>
                    </div>
                  </li>
                  <li>
                    <Link href={dashboardPath} className="font-medium">
                      Dashboard
                    </Link>
                  </li>
                  <li>
                    <button
                      type="button"
                      onClick={handleSignOut}
                      disabled={signingOut}
                      className="font-medium text-error"
                    >
                      {signingOut ? "Logging out..." : "Logout"}
                    </button>
                  </li>
                </ul>
              </div>
            ) : (
              <>
                <Link href="/login" className="btn btn-ghost btn-sm font-medium">
                  Login
                </Link>
                <Link href="/register" className="btn btn-primary btn-sm font-medium">
                  Register
                </Link>
              </>
            )}
          </div>
        </div>
      </div>

      {mobileOpen ? (
        <div
          id="mobile-navigation"
          className="border-t border-base-300 bg-base-100 lg:hidden"
        >
          <nav
            className="mx-auto flex max-w-6xl flex-col gap-1 px-4 py-3 sm:px-6"
            aria-label="Mobile navigation"
          >
            {NAV_LINKS.map((link) => {
              const active = isLinkActive(pathname, link.href);

              return (
                <Link
                  key={link.href}
                  href={link.href}
                  onClick={() => setMobileOpen(false)}
                  aria-current={active ? "page" : undefined}
                  className={`rounded-lg px-3 py-2.5 text-sm font-medium transition-colors ${
                    active
                      ? "bg-primary/10 text-primary"
                      : "text-base-content/80 hover:bg-base-200 hover:text-primary"
                  }`}
                >
                  {link.label}
                </Link>
              );
            })}

            <div className="my-2 h-px bg-base-300" />

            {isPending ? (
              <div className="flex items-center gap-2 px-3 py-2 text-sm text-base-content/70">
                <span className="loading loading-spinner loading-xs text-primary" />
                Checking your session...
              </div>
            ) : user ? (
              <div className="flex flex-col gap-2">
                <div className="flex items-center gap-3 rounded-box bg-base-200 p-3">
                  <div className="avatar">
                    <div className="w-10 rounded-full">
                      {user.image ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={user.image} alt={user.name || "Account avatar"} />
                      ) : (
                        <span className="flex h-full w-full items-center justify-center bg-primary text-sm font-semibold text-primary-content">
                          {getInitials(user.name)}
                        </span>
                      )}
                    </div>
                  </div>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-base-content">
                      {user.name}
                    </p>
                    <p className="truncate text-xs text-base-content/60">{user.email}</p>
                    <span className="mt-1 badge badge-secondary badge-xs border-none font-medium uppercase tracking-wide">
                      {getRoleLabel(user.role)}
                    </span>
                  </div>
                </div>
                <Link
                  href={dashboardPath}
                  onClick={() => setMobileOpen(false)}
                  className="btn btn-primary btn-sm w-full"
                >
                  Dashboard
                </Link>
                <button
                  type="button"
                  onClick={handleSignOut}
                  disabled={signingOut}
                  className="btn btn-outline btn-error btn-sm w-full"
                >
                  {signingOut ? "Logging out..." : "Logout"}
                </button>
              </div>
            ) : (
              <div className="flex gap-2">
                <Link
                  href="/login"
                  onClick={() => setMobileOpen(false)}
                  className="btn btn-outline btn-primary btn-sm flex-1"
                >
                  Login
                </Link>
                <Link
                  href="/register"
                  onClick={() => setMobileOpen(false)}
                  className="btn btn-primary btn-sm flex-1"
                >
                  Register
                </Link>
              </div>
            )}
          </nav>
        </div>
      ) : null}
    </header>
  );
}
