"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { toast } from "sonner";
import BookingStatusTracker from "@/components/dashboard/BookingStatusTracker";
import PayNowButton from "@/components/payments/PayNowButton";
import PaymentStatusBadge from "@/components/payments/PaymentStatusBadge";
import ConfirmDialog from "@/components/ui/ConfirmDialog";
import EmptyState from "@/components/ui/EmptyState";
import Icon from "@/components/ui/Icon";
import PageHeader from "@/components/ui/PageHeader";
import StatusBadge from "@/components/ui/StatusBadge";
import { BookingCardSkeleton } from "@/components/ui/Skeleton";
import { apiFetch } from "@/lib/api";
import {
  canCancelBooking,
  formatCurrency,
  formatDate,
  getBookingPackageName,
  getEntityId,
  getItems,
  titleCase,
} from "@/lib/format";
import { isAwaitingPayment } from "@/lib/payments";

const FILTERS = [
  { value: "all", label: "All" },
  { value: "pending", label: "Pending" },
  { value: "active", label: "Active" },
  { value: "completed", label: "Completed" },
  { value: "cancelled", label: "Cancelled / Rejected" },
];

function matchesFilter(booking, filter) {
  if (filter === "all") {
    return true;
  }

  if (filter === "active") {
    return ["confirmed", "preparation", "in_progress"].includes(booking.status);
  }

  if (filter === "cancelled") {
    return ["cancelled", "rejected"].includes(booking.status);
  }

  return booking.status === filter;
}

export default function CustomerBookings() {
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [filter, setFilter] = useState("all");
  const [cancelTarget, setCancelTarget] = useState(null);
  const [cancelling, setCancelling] = useState(false);
  const [reloadToken, setReloadToken] = useState(0);

  useEffect(() => {
    const controller = new AbortController();

    async function loadBookings() {
      try {
        const response = await apiFetch("/bookings/my?limit=100", {
          signal: controller.signal,
        });

        if (controller.signal.aborted) {
          return;
        }

        setBookings(getItems(response));
      } catch (fetchError) {
        if (fetchError?.name === "AbortError" || controller.signal.aborted) {
          return;
        }

        setError(fetchError.message || "Could not load your bookings.");
        toast.error(fetchError.message || "Could not load your bookings.");
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    loadBookings();
    return () => controller.abort();
  }, [reloadToken]);

  const filtered = bookings.filter((booking) => matchesFilter(booking, filter));

  async function handleCancel() {
    if (!cancelTarget) {
      return;
    }

    const bookingId = getEntityId(cancelTarget);
    setCancelling(true);

    try {
      await apiFetch(`/bookings/${bookingId}/cancel`, { method: "PATCH" });
      toast.success("Booking cancelled.");
      setCancelTarget(null);
      setBookings((current) =>
        current.map((booking) =>
          getEntityId(booking) === bookingId
            ? { ...booking, status: "cancelled" }
            : booking,
        ),
      );
    } catch (cancelError) {
      toast.error(cancelError.message || "Could not cancel this booking.");
    } finally {
      setCancelling(false);
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Customer dashboard"
        title="My bookings"
        description="Track every catering request, see status updates, and cancel pending requests."
        action={
          <Link href="/packages" className="btn btn-primary btn-sm font-medium">
            <Icon name="plus" className="h-4 w-4" />
            New booking
          </Link>
        }
      />

      <div className="flex flex-wrap gap-2">
        {FILTERS.map((item) => (
          <button
            key={item.value}
            type="button"
            onClick={() => setFilter(item.value)}
            className={`btn btn-sm font-medium ${
              filter === item.value ? "btn-primary" : "btn-outline border-base-300"
            }`}
          >
            {item.label}
            {item.value === "all" ? (
              <span className="badge badge-sm border-none bg-base-100/20">{bookings.length}</span>
            ) : null}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="space-y-4">
          {Array.from({ length: 3 }).map((_, index) => (
            <BookingCardSkeleton key={index} />
          ))}
        </div>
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
      ) : filtered.length === 0 ? (
        <EmptyState
          icon="calendar"
          title={bookings.length === 0 ? "No bookings yet" : "No bookings in this view"}
          description={
            bookings.length === 0
              ? "Request a catering package and it will appear here with live status updates."
              : "Try another status tab to see more of your bookings."
          }
          actionLabel={bookings.length === 0 ? "Browse packages" : "Show all bookings"}
          actionHref={bookings.length === 0 ? "/packages" : undefined}
          onAction={bookings.length > 0 ? () => setFilter("all") : undefined}
        />
      ) : (
        <div className="space-y-4">
          <AnimatePresence initial={false}>
            {filtered.map((booking, index) => {
              const bookingId = getEntityId(booking);
              const packageName = getBookingPackageName(booking);

              return (
                <motion.article
                  key={bookingId || index}
                  layout
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  transition={{ duration: 0.25 }}
                  className="rounded-box border border-base-300 bg-base-100 p-5 shadow-sm sm:p-6"
                >
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="font-serif text-xl font-semibold text-base-content">
                          {packageName}
                        </h2>
                        <StatusBadge status={booking.status} />
                        {isAwaitingPayment(booking) ? (
                          <PaymentStatusBadge booking={booking} />
                        ) : null}
                      </div>
                      <p className="mt-1.5 text-sm text-base-content/60">
                        {booking.eventType || "Event"} &middot; {formatDate(booking.eventDate)}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-xs uppercase tracking-wide text-base-content/50">
                        Total amount
                      </p>
                      <p className="text-lg font-semibold text-primary">
                        {formatCurrency(booking.totalAmount)}
                      </p>
                      <p className="text-xs text-base-content/55">
                        Payment: {titleCase(booking.paymentStatus || "pending")}
                      </p>
                    </div>
                  </div>

                  <div className="mt-4 flex flex-wrap gap-x-5 gap-y-2 text-sm text-base-content/65">
                    <span className="flex items-center gap-1.5">
                      <Icon name="mapPin" className="h-4 w-4 text-secondary" />
                      {booking.location || "Location not set"}
                    </span>
                    <span className="flex items-center gap-1.5">
                      <Icon name="users" className="h-4 w-4 text-secondary" />
                      {booking.guests || 0} guests
                    </span>
                    <span className="flex items-center gap-1.5">
                      <Icon name="clock" className="h-4 w-4 text-secondary" />
                      Requested {formatDate(booking.createdAt)}
                    </span>
                  </div>

                  <div className="mt-5 border-t border-base-300 pt-5">
                    <BookingStatusTracker status={booking.status} />
                  </div>

                  <div className="mt-5 flex flex-wrap justify-end gap-2">
                    {isAwaitingPayment(booking) ? (
                      <PayNowButton bookingId={bookingId} className="btn-primary btn-sm" />
                    ) : null}
                    {canCancelBooking(booking) ? (
                      <button
                        type="button"
                        onClick={() => setCancelTarget(booking)}
                        className="btn btn-outline btn-error btn-sm font-medium"
                      >
                        Cancel booking
                      </button>
                    ) : null}
                    <Link
                      href={`/dashboard/customer/bookings/${bookingId}`}
                      className="btn btn-primary btn-sm font-medium"
                    >
                      View details
                      <Icon name="arrowRight" className="h-4 w-4" />
                    </Link>
                  </div>
                </motion.article>
              );
            })}
          </AnimatePresence>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(cancelTarget)}
        title="Cancel this booking?"
        message={`This will cancel your request for ${
          cancelTarget ? getBookingPackageName(cancelTarget) : "this package"
        }. This action cannot be undone.`}
        confirmLabel="Cancel booking"
        cancelLabel="Keep booking"
        onConfirm={handleCancel}
        onCancel={() => {
          if (!cancelling) {
            setCancelTarget(null);
          }
        }}
        loading={cancelling}
      />
    </div>
  );
}
