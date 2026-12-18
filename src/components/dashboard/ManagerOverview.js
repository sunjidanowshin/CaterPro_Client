"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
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

const CONFIRMED_STATUSES = ["confirmed", "preparation", "in_progress"];

export default function ManagerOverview({ user }) {
  const [packagesTotal, setPackagesTotal] = useState(0);
  const [bookings, setBookings] = useState([]);
  const [bookingsTotal, setBookingsTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reloadToken, setReloadToken] = useState(0);

  useEffect(() => {
    const controller = new AbortController();

    async function loadOverview() {
      try {
        const [packagesResponse, bookingsResponse] = await Promise.all([
          apiFetch("/packages/mine?limit=100", { signal: controller.signal }),
          apiFetch("/manager/bookings?limit=100", { signal: controller.signal }),
        ]);

        if (controller.signal.aborted) {
          return;
        }

        const packageItems = getItems(packagesResponse);
        const bookingItems = getItems(bookingsResponse);

        setPackagesTotal(Number(packagesResponse?.total ?? packageItems.length));
        setBookingsTotal(Number(bookingsResponse?.total ?? bookingItems.length));
        setBookings(bookingItems);
      } catch (fetchError) {
        if (fetchError?.name === "AbortError" || controller.signal.aborted) {
          return;
        }

        setError(fetchError.message || "Could not load your dashboard overview.");
        toast.error(fetchError.message || "Could not load your dashboard overview.");
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    loadOverview();
    return () => controller.abort();
  }, [reloadToken]);

  const confirmedBookings = bookings.filter((booking) =>
    CONFIRMED_STATUSES.includes(booking.status),
  );
  const completedEvents = bookings.filter((booking) => booking.status === "completed");
  const paidBookings = bookings.filter((booking) => booking.paymentStatus === "paid");
  const totalRevenueReceived = paidBookings.reduce(
    (sum, booking) => sum + (Number(booking.totalAmount) || 0),
    0,
  );
  const awaitingPayment = completedEvents.filter(
    (booking) => booking.paymentStatus !== "paid",
  );
  const recentRequests = [...bookings]
    .sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0))
    .slice(0, 5);

  return (
    <div className="space-y-7">
      <PageHeader
        eyebrow="Manager dashboard"
        title={`Welcome back${user?.name ? `, ${user.name.split(" ")[0]}` : ""}`}
        description="Track your packages, customer requests, confirmed events, and revenue at a glance."
        action={
          <Link href="/dashboard/manager/packages" className="btn btn-primary btn-sm font-medium">
            <Icon name="plus" className="h-4 w-4" />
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
              label="Total catering packages"
              value={packagesTotal}
              icon="package"
              accent="primary"
              hint="Created by your business"
            />
            <StatCard
              label="Total booking requests"
              value={bookingsTotal}
              icon="calendar"
              accent="info"
              hint="All customer requests"
            />
            <StatCard
              label="Confirmed bookings"
              value={confirmedBookings.length}
              icon="shield"
              accent="success"
              hint="Confirmed, preparing, or in progress"
            />
            <StatCard
              label="Completed events"
              value={completedEvents.length}
              icon="check"
              accent="success"
              hint="Delivered catering services"
            />
            <StatCard
              label="Total revenue"
              value={formatCurrency(totalRevenueReceived)}
              icon="wallet"
              accent="secondary"
              hint="Received from paid bookings"
            />
            <StatCard
              label="Completed events awaiting payment"
              value={awaitingPayment.length}
              icon="clock"
              accent="warning"
              hint="Customers can pay after completion"
            />
          </>
        )}
      </div>

      <div className="grid gap-6 lg:grid-cols-[0.85fr_1.15fr]">
        <section className="rounded-box border border-base-300 bg-base-100 p-5 shadow-sm sm:p-6">
          <div className="flex items-center gap-2">
            <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-secondary/20 text-primary">
              <Icon name="wallet" className="h-4 w-4" />
            </span>
            <div>
              <h2 className="font-serif text-xl font-semibold text-base-content">
                Payment &amp; revenue overview
              </h2>
              <p className="text-xs text-base-content/55">Based on verified booking payment status</p>
            </div>
          </div>

          {loading ? (
            <div className="mt-5 space-y-3">
              <div className="h-20 animate-pulse rounded-box bg-base-200" />
              <div className="h-20 animate-pulse rounded-box bg-base-200" />
            </div>
          ) : error ? (
            <div className="mt-5">
              <EmptyState
                icon="alert"
                title="Overview unavailable"
                description={error}
                actionLabel="Try again"
                onAction={() => {
                  setLoading(true);
                  setError("");
                  setReloadToken((value) => value + 1);
                }}
              />
            </div>
          ) : (
            <div className="mt-5 space-y-3">
              <div className="rounded-box bg-base-200/70 p-4">
                <p className="text-xs font-semibold uppercase tracking-wide text-base-content/55">
                  Total revenue received
                </p>
                <p className="mt-1 text-2xl font-semibold text-primary">
                  {formatCurrency(totalRevenueReceived)}
                </p>
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="rounded-box bg-base-200/70 p-4">
                  <p className="text-xs font-semibold uppercase tracking-wide text-base-content/55">
                    Successful transactions
                  </p>
                  <p className="mt-1 text-xl font-semibold text-base-content">
                    {paidBookings.length}
                  </p>
                </div>
                <div className="rounded-box bg-base-200/70 p-4">
                  <p className="text-xs font-semibold uppercase tracking-wide text-base-content/55">
                    Awaiting payment
                  </p>
                  <p className="mt-1 text-xl font-semibold text-base-content">
                    {awaitingPayment.length}
                  </p>
                </div>
              </div>
              <p className="rounded-lg bg-base-200/50 p-3 text-xs leading-relaxed text-base-content/55">
                Payment status is updated only after verified payment. Online payment tools will be
                added in a later step.
              </p>
            </div>
          )}
        </section>

        <section className="rounded-box border border-base-300 bg-base-100 p-5 shadow-sm sm:p-6">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 className="font-serif text-xl font-semibold text-base-content">
                Recent booking requests
              </h2>
              <p className="mt-1 text-sm text-base-content/60">
                The latest requests from customers.
              </p>
            </div>
            <Link
              href="/dashboard/manager/bookings"
              className="btn btn-ghost btn-sm font-medium"
            >
              View all
              <Icon name="arrowRight" className="h-4 w-4" />
            </Link>
          </div>

          <div className="mt-5 space-y-3">
            {loading ? (
              Array.from({ length: 3 }).map((_, index) => <BookingCardSkeleton key={index} />)
            ) : error ? (
              <p className="rounded-box border border-dashed border-base-300 p-4 text-sm text-base-content/60">
                Recent requests could not be loaded right now.
              </p>
            ) : recentRequests.length === 0 ? (
              <EmptyState
                icon="calendar"
                title="No booking requests yet"
                description="When customers request one of your packages, their event details will appear here."
                actionLabel="View my packages"
                actionHref="/dashboard/manager/packages"
              />
            ) : (
              recentRequests.map((booking, index) => (
                <div
                  key={getEntityId(booking) || index}
                  className="rounded-box border border-base-300 bg-base-100 p-4"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <p className="font-semibold text-base-content">
                        {getBookingPackageName(booking)}
                      </p>
                      <p className="mt-1 text-sm text-base-content/60">
                        {booking.customerName || "Customer"} &middot; {formatDate(booking.eventDate)}
                      </p>
                    </div>
                    <StatusBadge status={booking.status} />
                  </div>
                  <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-base-300 pt-3 text-sm">
                    <span className="text-base-content/60">
                      {booking.guests || 0} guests &middot; {formatCurrency(booking.totalAmount)}
                    </span>
                    <Link
                      href="/dashboard/manager/bookings"
                      className="link link-primary text-sm font-medium"
                    >
                      Review request
                    </Link>
                  </div>
                </div>
              ))
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
