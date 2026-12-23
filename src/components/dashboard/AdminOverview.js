"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { toast } from "sonner";
import {
  BookingsPerManagerChart,
  MonthlyRevenueChart,
  PopularPackagesChart,
  StatusDistributionChart,
} from "@/components/charts/StatsCharts";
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
import {
  deriveAwaitingPayment,
  deriveBookingsPerManager,
  deriveMonthlyRevenue,
  derivePopularPackages,
  deriveStatusDistribution,
  getAwaitingPaymentList,
  getStats,
  normalizeBookingsPerManager,
  normalizeMonthlyRevenue,
  normalizePopularPackages,
  normalizeStatusDistribution,
  pickNumber,
} from "@/lib/stats";

function getAwaitingItemDetails(item) {
  const booking = item?.booking && typeof item.booking === "object" ? item.booking : item;
  const packageName =
    item?.packageName ||
    booking?.packageName ||
    booking?.package?.name ||
    item?.package?.name ||
    getBookingPackageName(booking);
  const customerName =
    item?.customerName ||
    item?.customer?.name ||
    booking?.customerName ||
    booking?.customer?.name ||
    "Customer";
  const amount = Number(
    item?.totalAmount ?? item?.amount ?? booking?.totalAmount ?? booking?.amount ?? 0,
  );
  const date = booking?.eventDate || booking?.createdAt || item?.createdAt;
  const managerName =
    booking?.businessName ||
    booking?.managerName ||
    item?.businessName ||
    item?.managerName ||
    "";

  return { packageName, customerName, amount, date, managerName };
}

export default function AdminOverview({ user }) {
  const [summary, setSummary] = useState({
    users: [],
    packages: [],
    bookings: [],
  });
  const [stats, setStats] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reloadToken, setReloadToken] = useState(0);

  useEffect(() => {
    const controller = new AbortController();

    async function loadOverview() {
      try {
        const [usersResult, packagesResult, bookingsResult, statsResult] =
          await Promise.allSettled([
            apiFetch("/admin/users?limit=100", { signal: controller.signal }),
            apiFetch("/admin/packages?limit=100", { signal: controller.signal }),
            apiFetch("/admin/bookings?limit=100", { signal: controller.signal }),
            apiFetch("/stats/admin", { signal: controller.signal }),
          ]);

        if (controller.signal.aborted) {
          return;
        }

        if (statsResult.status === "fulfilled") {
          setStats(getStats(statsResult.value));
        } else {
          setStats({});
        }

        setSummary({
          users: usersResult.status === "fulfilled" ? getItems(usersResult.value) : [],
          packages: packagesResult.status === "fulfilled" ? getItems(packagesResult.value) : [],
          bookings: bookingsResult.status === "fulfilled" ? getItems(bookingsResult.value) : [],
        });

        let nextError = "";
        for (const result of [usersResult, packagesResult, bookingsResult]) {
          if (result.status === "rejected") {
            const fetchError = result.reason;
            if (fetchError?.name !== "AbortError") {
              nextError = fetchError?.message || "Could not load the admin overview.";
              break;
            }
          }
        }

        if (nextError) {
          setError(nextError);
          toast.error(nextError);
        } else {
          setError("");
        }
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
  const computedRevenue = summary.bookings
    .filter((item) => item.paymentStatus === "paid")
    .reduce((sum, item) => sum + (Number(item.totalAmount) || 0), 0);
  const recentBookings = [...summary.bookings]
    .sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0))
    .slice(0, 5);

  const customersCount = pickNumber(stats, ["totalCustomers", "customers", "customerCount"], customers.length);
  const managersCount = pickNumber(stats, ["totalManagers", "managers", "managerCount"], managers.length);
  const activeManagersCount = pickNumber(stats, ["activeManagers"], activeManagers.length);
  const packagesCount = pickNumber(stats, ["totalPackages", "packages", "packageCount"], summary.packages.length);
  const availablePackagesCount = pickNumber(
    stats,
    ["availablePackages"],
    availablePackages.length,
  );
  const bookingsCount = pickNumber(stats, ["totalBookings", "bookings", "bookingCount"], summary.bookings.length);
  const pendingCount = pickNumber(stats, ["pendingBookings", "pending"], pendingBookings.length);
  const completedCount = pickNumber(
    stats,
    ["completedBookings", "completedEvents", "completed"],
    completedBookings.length,
  );
  const paidRevenue = pickNumber(
    stats,
    ["totalRevenue", "totalPaid", "paidRevenue", "revenue"],
    computedRevenue,
  );

  const monthlyRevenue = normalizeMonthlyRevenue(stats.monthlyRevenue);
  const monthlyData =
    monthlyRevenue.length > 0 ? monthlyRevenue : deriveMonthlyRevenue(summary.bookings);

  const statusDistribution = normalizeStatusDistribution(stats.statusDistribution);
  const statusData =
    statusDistribution.length > 0
      ? statusDistribution
      : deriveStatusDistribution(summary.bookings);

  const popularPackages = normalizePopularPackages(stats.popularPackages);
  const packageData =
    popularPackages.length > 0 ? popularPackages : derivePopularPackages(summary.bookings);

  const bookingsPerManager = normalizeBookingsPerManager(stats.bookingsPerManager);
  const managerData =
    bookingsPerManager.length > 0
      ? bookingsPerManager
      : deriveBookingsPerManager(summary.bookings);

  const statsAwaiting = getAwaitingPaymentList(stats);
  const awaitingPayment =
    statsAwaiting.length > 0 ? statsAwaiting : deriveAwaitingPayment(summary.bookings);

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
              label="Total registered customers"
              value={customersCount}
              icon="users"
              accent="primary"
              hint="Registered customer accounts"
            />
            <StatCard
              label="Total catering managers"
              value={managersCount}
              icon="building"
              accent="info"
              hint={`${activeManagersCount} active ${
                activeManagersCount === 1 ? "account" : "accounts"
              }`}
            />
            <StatCard
              label="Total catering packages"
              value={packagesCount}
              icon="package"
              accent="secondary"
              hint={`${availablePackagesCount} available to customers`}
            />
            <StatCard
              label="Total bookings"
              value={bookingsCount}
              icon="calendar"
              accent="success"
              hint={`${pendingCount} pending ${
                pendingCount === 1 ? "request" : "requests"
              }`}
            />
            <StatCard
              label="Total completed events"
              value={completedCount}
              icon="check"
              accent="primary"
              hint="Bookings marked completed by managers"
            />
            <StatCard
              label="Total revenue received"
              value={formatCurrency(paidRevenue)}
              icon="wallet"
              accent="secondary"
              hint="From verified paid bookings"
            />
          </>
        )}
      </div>

      {error ? (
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
      ) : loading ? (
        <div className="grid gap-6 lg:grid-cols-2">
          {Array.from({ length: 4 }).map((_, index) => (
            <div
              key={index}
              className="h-80 animate-pulse rounded-box border border-base-300 bg-base-100"
            />
          ))}
        </div>
      ) : (
        <div className="space-y-6">
          <div className="grid gap-6 lg:grid-cols-2">
            <MonthlyRevenueChart
              data={monthlyData}
              description="Revenue from paid bookings across the platform."
            />
            <StatusDistributionChart
              data={statusData}
              description="All bookings grouped by their current status."
            />
            <PopularPackagesChart
              data={packageData}
              description="Packages with the most booking requests."
            />
            <BookingsPerManagerChart
              data={managerData}
              description="Catering partners ranked by booking volume."
            />
          </div>
        </div>
      )}

      {!error && (
        <section className="rounded-box border border-base-300 bg-base-100 p-5 shadow-sm sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-serif text-xl font-semibold text-base-content">
                Awaiting payment
              </h2>
              <p className="mt-1 text-sm text-base-content/60">
                Completed events whose customers have not paid yet.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <span className="badge badge-warning border-none font-medium">
                {awaitingPayment.length} awaiting
              </span>
              <Link
                href="/dashboard/admin/transactions"
                className="btn btn-ghost btn-sm font-medium"
              >
                Transactions
                <Icon name="arrowRight" className="h-4 w-4" />
              </Link>
            </div>
          </div>

          {loading ? (
            <div className="mt-5 grid gap-3 md:grid-cols-2">
              {Array.from({ length: 2 }).map((_, index) => (
                <div
                  key={index}
                  className="rounded-box border border-base-300 bg-base-100 p-4"
                >
                  <div className="h-4 w-1/3 animate-pulse rounded bg-base-300/70" />
                  <div className="mt-3 h-4 w-1/2 animate-pulse rounded bg-base-300/70" />
                </div>
              ))}
            </div>
          ) : awaitingPayment.length === 0 ? (
            <p className="mt-5 rounded-box border border-dashed border-base-300 bg-base-200/40 p-5 text-center text-sm text-base-content/60">
              Every completed event has been paid. Nothing is awaiting payment right now.
            </p>
          ) : (
            <div className="mt-5 grid gap-3 md:grid-cols-2">
              {awaitingPayment.map((item, index) => {
                const details = getAwaitingItemDetails(item);
                return (
                  <div
                    key={getEntityId(item) || index}
                    className="rounded-box border border-base-300 bg-base-100 p-4"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="font-semibold text-base-content">{details.packageName}</p>
                        <p className="mt-1 text-sm text-base-content/60">
                          {details.customerName}
                          {details.managerName ? ` · ${details.managerName}` : ""}
                        </p>
                      </div>
                      <span className="badge badge-warning border-none font-medium">
                        Awaiting Payment
                      </span>
                    </div>
                    <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-base-300 pt-3 text-sm">
                      <span className="font-semibold text-primary">
                        {formatCurrency(details.amount)}
                      </span>
                      <span className="text-xs text-base-content/50">
                        {formatDate(details.date)}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      )}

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
            <Link
              href="/dashboard/admin/transactions"
              className="btn btn-outline btn-primary btn-sm justify-start font-medium"
            >
              <Icon name="wallet" className="h-4 w-4" />
              Review transactions &amp; refunds
            </Link>
          </div>
        </section>
      </div>
    </div>
  );
}
