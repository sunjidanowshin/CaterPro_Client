"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { toast } from "sonner";
import BookingStatusTracker from "@/components/dashboard/BookingStatusTracker";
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
  getBookingManagerName,
  getBookingPackageName,
  getEntityId,
  getItems,
} from "@/lib/format";
import { getStats, pickNumber } from "@/lib/stats";

const ACTIVE_STATUSES = ["pending", "confirmed", "preparation", "in_progress"];
const CONFIRMED_STATUSES = ["confirmed", "preparation", "in_progress"];

export default function CustomerOverview({ user }) {
  const [bookings, setBookings] = useState([]);
  const [stats, setStats] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reloadToken, setReloadToken] = useState(0);

  useEffect(() => {
    const controller = new AbortController();

    async function loadBookings() {
      try {
        const [bookingsResult, statsResult] = await Promise.allSettled([
          apiFetch("/bookings/my?limit=100", { signal: controller.signal }),
          apiFetch("/stats/customer", { signal: controller.signal }),
        ]);

        if (controller.signal.aborted) {
          return;
        }

        if (statsResult.status === "fulfilled") {
          setStats(getStats(statsResult.value));
        } else {
          setStats({});
        }

        if (bookingsResult.status === "rejected") {
          const fetchError = bookingsResult.reason;
          if (fetchError?.name === "AbortError") {
            return;
          }

          setError(fetchError.message || "Could not load your bookings.");
          toast.error(fetchError.message || "Could not load your bookings.");
        } else {
          setBookings(getItems(bookingsResult.value));
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    loadBookings();
    return () => controller.abort();
  }, [reloadToken]);

  const totalBookings = bookings.length;
  const pendingBookings = bookings.filter((booking) => booking.status === "pending");
  const confirmedBookings = bookings.filter((booking) =>
    CONFIRMED_STATUSES.includes(booking.status),
  );
  const completedBookings = bookings.filter((booking) => booking.status === "completed");
  const computedPaid = bookings
    .filter((booking) => booking.paymentStatus === "paid")
    .reduce((sum, booking) => sum + (Number(booking.totalAmount) || 0), 0);

  const pendingCount = pickNumber(
    stats,
    ["pendingBookings", "pending"],
    pendingBookings.length,
  );
  const confirmedCount = pickNumber(
    stats,
    ["confirmedBookings", "confirmed", "activeBookings"],
    confirmedBookings.length,
  );
  const completedCount = pickNumber(
    stats,
    ["completedBookings", "completedEvents", "completed"],
    completedBookings.length,
  );
  const totalBookingsCount = pickNumber(
    stats,
    ["totalBookings", "bookings", "total"],
    totalBookings,
  );
  const totalPaid = pickNumber(
    stats,
    ["totalPaid", "totalSpent", "totalRevenue", "paidAmount", "revenue"],
    computedPaid,
  );

  const activeBookings = bookings.filter((booking) =>
    ACTIVE_STATUSES.includes(booking.status),
  );
  const recentBookings = [...bookings]
    .sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0))
    .slice(0, 3);
  const nextEvent = [...activeBookings]
    .filter((booking) => booking.eventDate)
    .sort((a, b) => new Date(a.eventDate) - new Date(b.eventDate))[0];

  return (
    <div className="space-y-7">
      <PageHeader
        eyebrow="Customer dashboard"
        title={`Welcome back${user?.name ? `, ${user.name.split(" ")[0]}` : ""}`}
        description="Keep an eye on your catering requests, upcoming events, and booking progress."
        action={
          <Link href="/dashboard/customer/packages" className="btn btn-primary btn-sm font-medium">
            <Icon name="search" className="h-4 w-4" />
            Explore packages
          </Link>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
        {loading ? (
          Array.from({ length: 5 }).map((_, index) => <StatCardSkeleton key={index} />)
        ) : (
          <>
            <StatCard
              label="Total bookings"
              value={totalBookingsCount}
              icon="calendar"
              accent="primary"
            />
            <StatCard
              label="Pending requests"
              value={pendingCount}
              icon="clock"
              accent="warning"
            />
            <StatCard
              label="Confirmed bookings"
              value={confirmedCount}
              icon="shield"
              accent="info"
            />
            <StatCard
              label="Completed events"
              value={completedCount}
              icon="check"
              accent="success"
            />
            <StatCard
              label="Total amount paid"
              value={formatCurrency(totalPaid)}
              icon="wallet"
              accent="secondary"
              hint="Across paid bookings"
            />
          </>
        )}
      </div>

      <div className="grid gap-6 lg:grid-cols-[1.15fr_0.85fr]">
        <section className="rounded-box border border-base-300 bg-base-100 p-5 shadow-sm sm:p-6">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 className="font-serif text-xl font-semibold text-base-content">Recent bookings</h2>
              <p className="mt-1 text-sm text-base-content/60">Your latest catering requests.</p>
            </div>
            <Link href="/dashboard/customer/bookings" className="btn btn-ghost btn-sm font-medium">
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
                title="Could not load bookings"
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
                description="When you request a catering package, it will show up here."
                actionLabel="Browse packages"
                actionHref="/packages"
              />
            ) : (
              recentBookings.map((booking, index) => (
                <motion.div
                  key={getEntityId(booking) || index}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.05 }}
                  className="rounded-box border border-base-300 bg-base-100 p-4"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <p className="font-semibold text-base-content">
                        {getBookingPackageName(booking)}
                      </p>
                      <p className="mt-1 text-sm text-base-content/60">
                        {booking.eventType || "Event"} &middot; {formatDate(booking.eventDate)}
                      </p>
                    </div>
                    <StatusBadge status={booking.status} />
                  </div>
                  <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-base-300 pt-3 text-sm">
                    <span className="text-base-content/60">
                      {booking.guests || 0} guests &middot; {formatCurrency(booking.totalAmount)}
                    </span>
                    <Link
                      href={`/dashboard/customer/bookings/${getEntityId(booking)}`}
                      className="link link-primary text-sm font-medium"
                    >
                      View details
                    </Link>
                  </div>
                </motion.div>
              ))
            )}
          </div>
        </section>

        <div className="space-y-6">
          <section className="rounded-box border border-base-300 bg-base-100 p-5 shadow-sm sm:p-6">
            <h2 className="font-serif text-xl font-semibold text-base-content">Next event</h2>
            {loading ? (
              <div className="mt-5 space-y-3">
                <div className="h-5 w-2/3 animate-pulse rounded bg-base-300/70" />
                <div className="h-4 w-1/2 animate-pulse rounded bg-base-300/70" />
                <div className="h-4 w-3/4 animate-pulse rounded bg-base-300/70" />
              </div>
            ) : nextEvent ? (
              <div className="mt-5">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="font-semibold text-base-content">
                      {getBookingPackageName(nextEvent)}
                    </p>
                    <p className="mt-1 text-sm text-base-content/60">
                      {nextEvent.eventType || "Event"} &middot; {formatDate(nextEvent.eventDate)}
                    </p>
                  </div>
                  <StatusBadge status={nextEvent.status} />
                </div>
                <div className="mt-4 space-y-2 text-sm text-base-content/70">
                  <p className="flex items-center gap-2">
                    <Icon name="mapPin" className="h-4 w-4 text-secondary" />
                    {nextEvent.location || "Location not set"}
                  </p>
                  <p className="flex items-center gap-2">
                    <Icon name="users" className="h-4 w-4 text-secondary" />
                    {nextEvent.guests || 0} guests
                  </p>
                  <p className="flex items-center gap-2">
                    <Icon name="building" className="h-4 w-4 text-secondary" />
                    {getBookingManagerName(nextEvent)}
                  </p>
                </div>
                <div className="mt-5">
                  <BookingStatusTracker status={nextEvent.status} />
                </div>
                <Link
                  href={`/dashboard/customer/bookings/${getEntityId(nextEvent)}`}
                  className="btn btn-outline btn-primary btn-sm mt-5 w-full font-medium"
                >
                  View booking details
                </Link>
              </div>
            ) : (
              <p className="mt-4 text-sm leading-relaxed text-base-content/60">
                You have no upcoming events yet. Find a package you love and send your first
                booking request.
              </p>
            )}
          </section>

          <section className="rounded-box border border-base-300 bg-base-100 p-5 shadow-sm sm:p-6">
            <h2 className="font-serif text-xl font-semibold text-base-content">Quick links</h2>
            <div className="mt-4 flex flex-col gap-2">
              <Link
                href="/dashboard/customer/packages"
                className="btn btn-outline btn-primary btn-sm justify-start font-medium"
              >
                <Icon name="package" className="h-4 w-4" />
                Explore packages
              </Link>
              <Link
                href="/dashboard/customer/payments"
                className="btn btn-outline btn-primary btn-sm justify-start font-medium"
              >
                <Icon name="wallet" className="h-4 w-4" />
                Payment history
              </Link>
              <Link
                href="/dashboard/customer/profile"
                className="btn btn-outline btn-primary btn-sm justify-start font-medium"
              >
                <Icon name="user" className="h-4 w-4" />
                Update profile
              </Link>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
