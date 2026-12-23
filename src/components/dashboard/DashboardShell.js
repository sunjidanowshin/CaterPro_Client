"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { toast } from "sonner";
import AssistantChat from "@/components/chat/AssistantChat";
import NotificationBell from "@/components/NotificationBell";
import Icon from "@/components/ui/Icon";
import Logo from "@/components/ui/Logo";
import { clearAuthTokenCache } from "@/lib/api";
import { authClient } from "@/lib/auth-client";
import { getDashboardPath, getRoleLabel, normalizeRole } from "@/lib/validation";
import Avatar from "@/components/ui/Avatar";

const NAVIGATION = {
  customer: [
    { href: "/dashboard/customer", label: "Overview", icon: "dashboard", exact: true },
    { href: "/dashboard/customer/packages", label: "Explore Packages", icon: "package" },
    { href: "/dashboard/customer/bookings", label: "My Bookings", icon: "calendar" },
    { href: "/dashboard/customer/payments", label: "Payments", icon: "wallet" },
    { href: "/dashboard/customer/profile", label: "Profile", icon: "user" },
  ],
  manager: [
    { href: "/dashboard/manager", label: "Overview", icon: "dashboard", exact: true },
    { href: "/dashboard/manager/packages", label: "My Packages", icon: "package" },
    { href: "/dashboard/manager/bookings", label: "Booking Requests", icon: "calendar" },
    { href: "/dashboard/manager/events", label: "Confirmed Events", icon: "check" },
    { href: "/dashboard/manager/payments", label: "Payments", icon: "wallet" },
    { href: "/dashboard/manager/profile", label: "Business Profile", icon: "building" },
  ],
  admin: [
    { href: "/dashboard/admin", label: "Overview", icon: "dashboard", exact: true },
    { href: "/dashboard/admin/customers", label: "Customers", icon: "users" },
    { href: "/dashboard/admin/managers", label: "Managers", icon: "building" },
    { href: "/dashboard/admin/packages", label: "Packages", icon: "package" },
    { href: "/dashboard/admin/categories", label: "Categories", icon: "list" },
    { href: "/dashboard/admin/bookings", label: "All Bookings", icon: "calendar" },
    { href: "/dashboard/admin/transactions", label: "Transactions", icon: "wallet" },
    { href: "/dashboard/admin/reviews", label: "Reviews", icon: "star" },
    { href: "/dashboard/admin/reports", label: "Reports", icon: "flag" },
    { href: "/dashboard/admin/messages", label: "Messages", icon: "message" },
  ],
};

function isItemActive(pathname, item) {
  if (item.exact) {
    return pathname === item.href;
  }

  return pathname === item.href || pathname.startsWith(`${item.href}/`);
}

export default function DashboardShell({ user, children }) {
  const pathname = usePathname();
  const router = useRouter();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);

  const role = normalizeRole(user?.role);
  const items = NAVIGATION[role] || NAVIGATION.customer;
  const dashboardHref = getDashboardPath(role);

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

      clearAuthTokenCache();
      toast.success("You have been logged out.");
      router.push("/");
      router.refresh();
    } catch {
      toast.error("Could not log out. Please try again.");
    } finally {
      setSigningOut(false);
    }
  }

  const sidebarContent = (
    <div className="flex h-full flex-col">
      <div className="flex h-16 items-center gap-2 border-b border-base-300 px-5">
        <Logo
          href={dashboardHref}
          size="sm"
          onClick={() => setSidebarOpen(false)}
        />
      </div>

      <div className="border-b border-base-300 p-4">
        <div className="flex items-center gap-3 rounded-box bg-base-200/70 p-3">
          <Avatar user={user} size="md" />
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold text-base-content">
              {user?.name || "Account"}
            </p>
            <p className="truncate text-xs text-base-content/55">{user?.email}</p>
            <span className="badge badge-secondary badge-xs mt-1.5 border-none font-medium uppercase tracking-wide">
              {getRoleLabel(role)}
            </span>
          </div>
        </div>
      </div>

      <nav className="flex-1 space-y-1 overflow-y-auto p-4" aria-label="Dashboard navigation">
        {items.map((item) => {
          const active = isItemActive(pathname, item);

          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setSidebarOpen(false)}
              className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors ${
                active
                  ? "bg-primary text-primary-content shadow-sm"
                  : "text-base-content/70 hover:bg-base-200 hover:text-primary"
              }`}
            >
              <Icon name={item.icon} className="h-4 w-4 shrink-0" />
              {item.label}
            </Link>
          );
        })}
      </nav>

      <div className="space-y-1 border-t border-base-300 p-4">
        <Link
          href="/"
          onClick={() => setSidebarOpen(false)}
          className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-base-content/70 transition-colors hover:bg-base-200 hover:text-primary"
        >
          <Icon name="home" className="h-4 w-4" />
          Public site
        </Link>
        <button
          type="button"
          onClick={handleSignOut}
          disabled={signingOut}
          className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-error transition-colors hover:bg-error/10"
        >
          {signingOut ? (
            <span className="loading loading-spinner loading-xs" />
          ) : (
            <Icon name="logout" className="h-4 w-4" />
          )}
          {signingOut ? "Logging out..." : "Logout"}
        </button>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-base-200">
      <aside className="sticky top-0 hidden h-screen w-64 shrink-0 border-r border-base-300 bg-base-100 lg:block">
        {sidebarContent}
      </aside>

      <AnimatePresence>
        {sidebarOpen ? (
          <motion.div
            className="fixed inset-0 z-50 flex lg:hidden"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          >
            <div
              className="absolute inset-0 bg-neutral/50 backdrop-blur-sm"
              onClick={() => setSidebarOpen(false)}
              aria-hidden="true"
            />
            <motion.aside
              initial={{ x: -280 }}
              animate={{ x: 0 }}
              exit={{ x: -280 }}
              transition={{ type: "tween", duration: 0.22 }}
              className="relative z-10 h-full w-64 border-r border-base-300 bg-base-100 shadow-2xl"
            >
              {sidebarContent}
            </motion.aside>
          </motion.div>
        ) : null}
      </AnimatePresence>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-3 border-b border-base-300 bg-base-100/95 px-4 backdrop-blur sm:px-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="btn btn-ghost btn-square btn-sm lg:hidden"
              aria-label="Open dashboard navigation"
            >
              <Icon name="menu" className="h-5 w-5" />
            </button>
            <div>
              <p className="text-sm font-semibold text-base-content">
                {getRoleLabel(role)} workspace
              </p>
              <p className="hidden text-xs text-base-content/55 sm:block">
                Welcome back, {user?.name || "there"}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            <Link href="/packages" className="btn btn-ghost btn-sm hidden font-medium sm:inline-flex">
              <Icon name="search" className="h-4 w-4" />
              Browse packages
            </Link>
            <NotificationBell />
            <div className="flex items-center gap-2 rounded-full border border-base-300 bg-base-100 py-1 pl-1 pr-3">
              <Avatar user={user} size="sm" />
              <div className="hidden text-left sm:block">
                <p className="max-w-32 truncate text-xs font-semibold text-base-content">
                  {user?.name || "Account"}
                </p>
                <p className="text-[0.65rem] text-base-content/55">{getRoleLabel(role)}</p>
              </div>
            </div>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8">{children}</main>
      </div>

      {role === "customer" ? <AssistantChat userName={user?.name} /> : null}
    </div>
  );
}
