"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { toast } from "sonner";
import EmptyState from "@/components/ui/EmptyState";
import Icon from "@/components/ui/Icon";
import PageHeader from "@/components/ui/PageHeader";
import StatCard from "@/components/ui/StatCard";
import StatusBadge from "@/components/ui/StatusBadge";
import { BookingCardSkeleton, StatCardSkeleton } from "@/components/ui/Skeleton";
import { apiFetch } from "@/lib/api";
import {
  formatCurrency,
  formatDate,
  getBookingPackageName,
  getEntityId,
  getItems,
} from "@/lib/format";

export default function AdminOverview({ user }) {
  const [summary, setSummary] = useState({
    users: [],
    packages: [],
    bookings: [],
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reloadToken, setReloadToken] = useState(0);

  useEffect(() => {
    const controller = new AbortController();

    async function loadOverview() {
      try {
        const [usersResponse, packagesResponse, bookingsResponse] = await Promise.all([
          apiFetch("/admin/users?limit=100", { signal: controller.signal }),
          apiFetch("/admin/packages?limit=100", { signal: controller.signal }),
          apiFetch("/admin/bookings?limit=100", { signal: controller.signal }),
        ]);

        if (controller.signal.aborted) {
          return;
        }

        setSummary({
          users: getItems(usersResponse),
          packages: getItems(packagesResponse),
          bookings: getItems(bookingsResponse),
        });
      } catch (fetchError) {
        if (fetchError?.name === "AbortError" || controller.signal.aborted) {
          return;
        }

        setError(fetchError.message || "Could not load the admin overview.");
        toast.error(fetchError.message || "Could not load the admin overview.");
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    loadOverview();
    return () => controller.abort();
  }, [reloadToken]);

  const customers = summary.users.filter((item) => item.role === "customer");
  const managers = summary.users.filter((item) => item.role === "manager");
  const activeManagers = managers.filter((item) => item.active !== false);
  const availablePackages = summary.packages.filter((item) => item.status === "available");
  const pendingBookings = summary.bookings.filter((item) => item.status === "pending");
  const completedBookings = summary.bookings.filter((item) => item.status === "completed");
  const paidRevenue = summary.bookings
    .filter((item) => item.paymentStatus === "paid")
    .reduce((sum, item) => sum + (Number(item.totalAmount) || 0), 0);
  const recentBookings = [...summary.bookings]
    .sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0))
    .slice(0, 5);

  return (
    <div className="space-y-7">
      <PageHeader
        eyebrow="Admin dashboard"
        title={`Welcome back${user?.name ? `, ${user.name.split(" ")[0]}` : ""}`}
        description="Oversee customers, catering managers, packages, categories, and every booking on CaterPro."
        action={
          <Link href="/dashboard/admin/packages" className="btn btn-primary btn-sm font-medium">
            <Icon name="package" className="h-4 w-4" />
            Manage packages
          </Link>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {loading ? (
          Array.from({ length: 6 }).map((_, index) => <StatCardSkeleton key={index} />)
        ) : (
          <>
            <StatCard
              label="Customers"
              value={customers.length}
              icon="users"
              accent="primary"
              hint="Registered customer accounts"
            />
            <StatCard
              label="Managers"
              value={managers.length}
              icon="building"
              accent="info"
              hint={`${activeManagers.length} active ${
                activeManagers.length === 1 ? "account" : "accounts"
              }`}
            />
            <StatCard
              label="Catering packages"
              value={summary.packages.length}
              icon="package"
              accent="secondary"
              hint={`${availablePackages.length} available to customers`}
            />
            <StatCard
              label="All bookings"
              value={summary.bookings.length}
              icon="calendar"
              accent="success"
              hint={`${completedBookings.length} completed events`}
            />
            <StatCard
              label="Pending booking requests"
              value={pendingBookings.length}
              icon="clock"
              accent="warning"
              hint="Waiting for manager response"
            />
            <StatCard
              label="Paid booking value"
              value={formatCurrency(paidRevenue)}
              icon="wallet"
              accent="secondary"
              hint="Across bookings marked paid"
            />
          </>
        )}
      </div>

      <div className="grid gap-6 lg:grid-cols-[1.15fr_0.85fr]">
        <section className="rounded-box border border-base-300 bg-base-100 p-5 shadow-sm sm:p-6">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 className="font-serif text-xl font-semibold text-base-content">
                Recent bookings
              </h2>
              <p className="mt-1 text-sm text-base-content/60">
                The latest booking activity across the platform.
              </p>
            </div>
            <Link href="/dashboard/admin/bookings" className="btn btn-ghost btn-sm font-medium">
              View all
              <Icon name="arrowRight" className="h-4 w-4" />
            </Link>
          </div>

          <div className="mt-5 space-y-3">
            {loading ? (
              Array.from({ length: 3 }).map((_, index) => <BookingCardSkeleton key={index} />)
            ) : error ? (
              <EmptyState
                icon="alert"
                title="Could not load overview"
                description={error}
                actionLabel="Try again"
                onAction={() => {
                  setLoading(true);
                  setError("");
                  setReloadToken((value) => value + 1);
                }}
              />
            ) : recentBookings.length === 0 ? (
              <EmptyState
                icon="calendar"
                title="No bookings yet"
                description="Booking activity will appear here once customers start requesting packages."
              />
            ) : (
              recentBookings.map((booking, index) => (
                <motion.div
                  key={getEntityId(booking) || index}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.04 }}
                  className="rounded-box border border-base-300 bg-base-100 p-4"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <p className="font-semibold text-base-content">
                        {getBookingPackageName(booking)}
                      </p>
                      <p className="mt-1 text-sm text-base-content/60">
                        {booking.customerName || "Customer"} &middot;{" "}
                        {formatDate(booking.eventDate)}
                      </p>
                    </div>
                    <StatusBadge status={booking.status} />
                  </div>
                  <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-base-300 pt-3 text-sm">
                    <span className="text-base-content/60">
                      {booking.guests || 0} guests &middot;{" "}
                      {formatCurrency(booking.totalAmount)}
                    </span>
                    <span className="text-xs text-base-content/50">
                      {booking.businessName || booking.managerName || "CaterPro partner"}
                    </span>
                  </div>
                </motion.div>
              ))
            )}
          </div>
        </section>

        <section className="h-fit rounded-box border border-base-300 bg-base-100 p-5 shadow-sm sm:p-6">
          <h2 className="font-serif text-xl font-semibold text-base-content">Management shortcuts</h2>
          <p className="mt-1 text-sm text-base-content/60">
            Jump straight to the areas you manage most.
          </p>
          <div className="mt-5 grid gap-2">
            <Link
              href="/dashboard/admin/customers"
              className="btn btn-outline btn-primary btn-sm justify-start font-medium"
            >
              <Icon name="users" className="h-4 w-4" />
              Manage customers &amp; roles
            </Link>
            <Link
              href="/dashboard/admin/managers"
              className="btn btn-outline btn-primary btn-sm justify-start font-medium"
            >
              <Icon name="building" className="h-4 w-4" />
              Manage catering managers
            </Link>
            <Link
              href="/dashboard/admin/categories"
              className="btn btn-outline btn-primary btn-sm justify-start font-medium"
            >
              <Icon name="list" className="h-4 w-4" />
              Manage categories
            </Link>
            <Link
              href="/dashboard/admin/bookings"
              className="btn btn-outline btn-primary btn-sm justify-start font-medium"
            >
              <Icon name="calendar" className="h-4 w-4" />
              Review all bookings
            </Link>
          </div>
        </section>
      </div>
    </div>
  );
}
