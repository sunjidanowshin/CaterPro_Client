"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { toast } from "sonner";
import BookingReview from "@/components/dashboard/BookingReview";
import BookingStatusTracker from "@/components/dashboard/BookingStatusTracker";
import ReportIssueModal from "@/components/dashboard/ReportIssueModal";
import PayNowButton from "@/components/payments/PayNowButton";
import PaymentStatusBadge from "@/components/payments/PaymentStatusBadge";
import ConfirmDialog from "@/components/ui/ConfirmDialog";
import EmptyState from "@/components/ui/EmptyState";
import Icon from "@/components/ui/Icon";
import SmartImage from "@/components/ui/SmartImage";
import StatusBadge from "@/components/ui/StatusBadge";
import { Skeleton } from "@/components/ui/Skeleton";
import { apiFetch } from "@/lib/api";
import {
  canCancelBooking,
  formatCurrency,
  formatDate,
  formatDateTime,
  getBookingManagerName,
  getBookingPackageName,
  getCategoryImage,
} from "@/lib/format";
import { isAwaitingPayment } from "@/lib/payments";

function extractBooking(response) {
  return response?.booking || response?.data?.booking || response?.data || response || null;
}

function BookingDetailSkeleton() {
  return (
    <div className="space-y-6">
      <Skeleton className="h-5 w-48" />
      <Skeleton className="h-10 w-80" />
      <div className="grid gap-6 lg:grid-cols-[1.15fr_0.85fr]">
        <div className="space-y-4 rounded-box border border-base-300 bg-base-100 p-6">
          <Skeleton className="h-6 w-40" />
          <div className="grid gap-4 sm:grid-cols-2">
            {Array.from({ length: 6 }).map((_, index) => (
              <Skeleton key={index} className="h-16 w-full" />
            ))}
          </div>
          <Skeleton className="h-24 w-full" />
        </div>
        <div className="space-y-4">
          <Skeleton className="h-48 w-full rounded-box" />
          <Skeleton className="h-36 w-full rounded-box" />
        </div>
      </div>
    </div>
  );
}

export default function BookingDetails({ bookingId }) {
  const [booking, setBooking] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [reportOpen, setReportOpen] = useState(false);
  const [reported, setReported] = useState(false);
  const [cancelling, setCancelling] = useState(false);
  const [reloadToken, setReloadToken] = useState(0);

  useEffect(() => {
    const controller = new AbortController();

    async function loadBooking() {
      try {
        const response = await apiFetch(`/bookings/${bookingId}`, {
          signal: controller.signal,
        });

        if (controller.signal.aborted) {
          return;
        }

        setBooking(extractBooking(response));
        setError("");
      } catch (fetchError) {
        if (fetchError?.name === "AbortError" || controller.signal.aborted) {
          return;
        }

        setError(fetchError.message || "Could not load this booking.");
        setBooking(null);
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    loadBooking();
    return () => controller.abort();
  }, [bookingId, reloadToken]);

  useEffect(() => {
    function refreshOnReturn() {
      if (document.visibilityState === "visible") {
        setReloadToken((value) => value + 1);
      }
    }

    window.addEventListener("focus", refreshOnReturn);
    document.addEventListener("visibilitychange", refreshOnReturn);

    return () => {
      window.removeEventListener("focus", refreshOnReturn);
      document.removeEventListener("visibilitychange", refreshOnReturn);
    };
  }, []);

  async function handleCancel() {
    setCancelling(true);

    try {
      await apiFetch(`/bookings/${bookingId}/cancel`, { method: "PATCH" });
      toast.success("Booking cancelled.");
      setConfirmOpen(false);
      setBooking((current) => (current ? { ...current, status: "cancelled" } : current));
    } catch (cancelError) {
      toast.error(cancelError.message || "Could not cancel this booking.");
    } finally {
      setCancelling(false);
    }
  }

  if (loading) {
    return <BookingDetailSkeleton />;
  }

  if (error || !booking) {
    return (
      <EmptyState
        icon="calendar"
        title="Booking not found"
        description={error || "This booking may no longer be available."}
        actionLabel="Back to my bookings"
        actionHref="/dashboard/customer/bookings"
      />
    );
  }

  const packageName = getBookingPackageName(booking);
  const managerName = getBookingManagerName(booking);
  const menuItems = Array.isArray(booking.packageMenuItems) ? booking.packageMenuItems : [];
  const image = booking.packageImage || getCategoryImage(booking.packageCategory);
  const paymentStatus = booking.paymentStatus || "pending";
  const packageHref = booking.packageId ? `/packages/${booking.packageId}` : null;
  const paymentInfo =
    booking.payment && typeof booking.payment === "object" ? booking.payment : null;
  const paidAt = booking.paidAt || paymentInfo?.paidAt || paymentInfo?.createdAt;
  const paymentMethod =
    booking.paymentMethod || paymentInfo?.paymentMethod || paymentInfo?.method;
  const paymentReference =
    booking.paymentId ||
    booking.transactionId ||
    booking.stripeSessionId ||
    paymentInfo?._id ||
    paymentInfo?.transactionId ||
    paymentInfo?.sessionId;
  const amountPaid = booking.amountPaid ?? paymentInfo?.amount ?? booking.totalAmount;

  return (
    <div className="space-y-6">
      <Link
        href="/dashboard/customer/bookings"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-base-content/60 hover:text-primary"
      >
        <Icon name="chevronLeft" className="h-4 w-4" />
        Back to my bookings
      </Link>

      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-secondary">
            Booking details
          </p>
          <div className="mt-1 flex flex-wrap items-center gap-3">
            <h1 className="font-serif text-2xl font-semibold tracking-tight text-primary sm:text-3xl">
              {packageName}
            </h1>
            <StatusBadge status={booking.status} />
            {isAwaitingPayment(booking) ? (
              <PaymentStatusBadge booking={booking} />
            ) : null}
          </div>
          <p className="mt-2 text-sm text-base-content/60">
            Requested on {formatDateTime(booking.createdAt)}
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {isAwaitingPayment(booking) ? (
            <PayNowButton bookingId={bookingId} className="btn-primary btn-sm" />
          ) : null}
          <button
            type="button"
            onClick={() => setReportOpen(true)}
            disabled={reported}
            className={`btn btn-sm font-medium ${
              reported
                ? "btn-outline border-success/40 text-success"
                : "btn-outline border-base-300"
            }`}
          >
            <Icon name={reported ? "check" : "flag"} className="h-4 w-4" />
            {reported ? "Report submitted" : "Report an issue"}
          </button>
          {canCancelBooking(booking) ? (
            <button
              type="button"
              onClick={() => setConfirmOpen(true)}
              className="btn btn-outline btn-error btn-sm font-medium"
            >
              Cancel booking
            </button>
          ) : null}
        </div>
      </div>

      <motion.section
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        className="rounded-box border border-base-300 bg-base-100 p-5 shadow-sm sm:p-6"
      >
        <h2 className="font-serif text-xl font-semibold text-base-content">Booking progress</h2>
        <div className="mt-5">
          <BookingStatusTracker status={booking.status} />
        </div>
      </motion.section>

      <div className="grid gap-6 lg:grid-cols-[1.15fr_0.85fr]">
        <div className="space-y-6">
          <section className="rounded-box border border-base-300 bg-base-100 p-5 shadow-sm sm:p-6">
            <h2 className="font-serif text-xl font-semibold text-base-content">Event details</h2>
            <dl className="mt-5 grid gap-4 sm:grid-cols-2">
              <div className="rounded-box bg-base-200/60 p-4">
                <dt className="text-xs font-semibold uppercase tracking-wide text-base-content/50">
                  Event type
                </dt>
                <dd className="mt-1 font-medium text-base-content">{booking.eventType || "Not set"}</dd>
              </div>
              <div className="rounded-box bg-base-200/60 p-4">
                <dt className="text-xs font-semibold uppercase tracking-wide text-base-content/50">
                  Event date
                </dt>
                <dd className="mt-1 font-medium text-base-content">{formatDate(booking.eventDate)}</dd>
              </div>
              <div className="rounded-box bg-base-200/60 p-4">
                <dt className="text-xs font-semibold uppercase tracking-wide text-base-content/50">
                  Guests
                </dt>
                <dd className="mt-1 font-medium text-base-content">{booking.guests || 0} guests</dd>
              </div>
              <div className="rounded-box bg-base-200/60 p-4">
                <dt className="text-xs font-semibold uppercase tracking-wide text-base-content/50">
                  Location
                </dt>
                <dd className="mt-1 font-medium text-base-content">{booking.location || "Not set"}</dd>
              </div>
              <div className="rounded-box bg-base-200/60 p-4 sm:col-span-2">
                <dt className="text-xs font-semibold uppercase tracking-wide text-base-content/50">
                  Special instructions
                </dt>
                <dd className="mt-1 whitespace-pre-line text-sm leading-relaxed text-base-content/75">
                  {booking.instructions || "No special instructions provided."}
                </dd>
              </div>
            </dl>
          </section>

          <section className="rounded-box border border-base-300 bg-base-100 p-5 shadow-sm sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-serif text-xl font-semibold text-base-content">
                  Included menu items
                </h2>
                <p className="mt-1 text-sm text-base-content/60">
                  The menu included with your booking at the time it was requested.
                </p>
              </div>
              <span className="badge badge-outline border-base-300 text-xs text-base-content/60">
                {menuItems.length} {menuItems.length === 1 ? "item" : "items"}
              </span>
            </div>

            {menuItems.length === 0 ? (
              <p className="mt-4 rounded-box border border-dashed border-base-300 bg-base-200/50 p-4 text-sm text-base-content/60">
                No menu items were listed for this booking. Contact your catering manager for the
                full menu.
              </p>
            ) : (
              <div className="mt-5 grid gap-4 sm:grid-cols-2">
                {menuItems.map((item, index) => (
                  <article
                    key={`${item.name || "item"}-${index}`}
                    className="flex h-full gap-3 rounded-box border border-base-300 bg-base-100 p-3"
                  >
                    <div className="h-16 w-16 shrink-0 overflow-hidden rounded-lg bg-base-200">
                      <SmartImage
                        src={item.image}
                        alt={item.name || "Menu item"}
                        icon="utensils"
                        iconClassName="h-6 w-6"
                      />
                    </div>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <h3 className="text-sm font-semibold text-base-content">
                          {item.name || "Menu item"}
                        </h3>
                        {item.foodCategory ? (
                          <span className="badge badge-secondary badge-xs border-none font-medium">
                            {item.foodCategory}
                          </span>
                        ) : null}
                      </div>
                      <p className="mt-1 text-xs leading-relaxed text-base-content/65">
                        {item.description || "No description provided."}
                      </p>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </section>
        </div>

        <div className="space-y-6">
          <section className="overflow-hidden rounded-box border border-base-300 bg-base-100 shadow-sm">
            <div className="aspect-[16/9] w-full overflow-hidden bg-base-200">
              <SmartImage
                src={image}
                fallbackSrc={getCategoryImage(booking.packageCategory)}
                alt={packageName}
                icon="utensils"
                iconClassName="h-10 w-10 opacity-50"
              />
            </div>
            <div className="p-5">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wide text-secondary">Package</p>
                  <h2 className="mt-1 font-serif text-lg font-semibold text-base-content">
                    {packageName}
                  </h2>
                </div>
                {booking.packageCategory ? (
                  <span className="badge badge-secondary badge-sm border-none">
                    {booking.packageCategory}
                  </span>
                ) : null}
              </div>
              {booking.packageDescription ? (
                <p className="mt-2 text-sm leading-relaxed text-base-content/65">
                  {booking.packageDescription}
                </p>
              ) : null}
              <div className="mt-3 space-y-1.5 text-sm text-base-content/65">
                <p className="flex items-center gap-2">
                  <Icon name="building" className="h-4 w-4 text-secondary" />
                  {managerName}
                </p>
                <p className="flex items-center gap-2">
                  <Icon name="wallet" className="h-4 w-4 text-secondary" />
                  {formatCurrency(booking.packagePricePerPerson)} per person
                </p>
                {booking.packageMinGuests ? (
                  <p className="flex items-center gap-2">
                    <Icon name="users" className="h-4 w-4 text-secondary" />
                    Minimum {booking.packageMinGuests} guests
                  </p>
                ) : null}
              </div>
              {packageHref ? (
                <Link
                  href={packageHref}
                  className="btn btn-outline btn-primary btn-sm mt-4 w-full font-medium"
                >
                  View package
                </Link>
              ) : null}
            </div>
          </section>

          <section className="rounded-box border border-base-300 bg-base-100 p-5 shadow-sm">
            <h2 className="font-serif text-lg font-semibold text-base-content">Payment summary</h2>
            <div className="mt-4 space-y-3 text-sm">
              <div className="flex items-center justify-between gap-4">
                <span className="text-base-content/60">Price per person</span>
                <span className="font-medium text-base-content">
                  {formatCurrency(booking.packagePricePerPerson)}
                </span>
              </div>
              <div className="flex items-center justify-between gap-4">
                <span className="text-base-content/60">Guests</span>
                <span className="font-medium text-base-content">{booking.guests || 0}</span>
              </div>
              <div className="flex items-center justify-between gap-4 border-t border-base-300 pt-3">
                <span className="font-medium text-base-content">Total booking amount</span>
                <span className="text-lg font-semibold text-primary">
                  {formatCurrency(booking.totalAmount)}
                </span>
              </div>
              <div className="flex items-center justify-between gap-4">
                <span className="text-base-content/60">Payment status</span>
                <PaymentStatusBadge booking={booking} />
              </div>
            </div>
            <p className="mt-4 rounded-lg bg-base-200/70 p-3 text-xs leading-relaxed text-base-content/55">
              The total booking amount is calculated by the server from the package price per person
              and your guest count.
            </p>
            {paymentStatus === "paid" ? (
              <div className="mt-4 rounded-box border border-success/30 bg-success/10 p-4">
                <div className="flex items-center justify-between gap-3">
                  <p className="flex items-center gap-2 text-sm font-semibold text-base-content">
                    <Icon name="check" className="h-4 w-4 text-success" />
                    Payment received
                  </p>
                  <StatusBadge status={paymentStatus} />
                </div>
                <dl className="mt-3 space-y-1.5 text-xs text-base-content/70">
                  <div className="flex items-center justify-between gap-3">
                    <dt>Amount paid</dt>
                    <dd className="font-medium text-base-content">
                      {formatCurrency(amountPaid)}
                    </dd>
                  </div>
                  {paidAt ? (
                    <div className="flex items-center justify-between gap-3">
                      <dt>Paid on</dt>
                      <dd className="font-medium text-base-content">{formatDateTime(paidAt)}</dd>
                    </div>
                  ) : null}
                  {paymentMethod ? (
                    <div className="flex items-center justify-between gap-3">
                      <dt>Payment method</dt>
                      <dd className="font-medium capitalize text-base-content">
                        {String(paymentMethod).replace(/_/g, " ")}
                      </dd>
                    </div>
                  ) : null}
                  {paymentReference ? (
                    <div className="flex items-center justify-between gap-3">
                      <dt>Reference</dt>
                      <dd className="max-w-[60%] truncate font-mono text-[0.7rem] text-base-content">
                        {String(paymentReference)}
                      </dd>
                    </div>
                  ) : null}
                </dl>
                <Link
                  href="/dashboard/customer/payments"
                  className="btn btn-outline btn-primary btn-sm mt-4 w-full font-medium"
                >
                  View payment history
                </Link>
              </div>
            ) : booking.status === "completed" ? (
              <div className="mt-4 rounded-box border border-warning/40 bg-warning/10 p-4">
                <p className="flex items-center gap-2 text-sm font-semibold text-base-content">
                  <Icon name="clock" className="h-4 w-4 text-accent" />
                  Awaiting Payment
                </p>
                <p className="mt-1 text-xs leading-relaxed text-base-content/65">
                  Your event is complete. Complete your payment securely online to finalize this
                  booking.
                </p>
              </div>
            ) : (
              <p className="mt-2 rounded-lg bg-base-200/70 p-3 text-xs leading-relaxed text-base-content/55">
                Online payment becomes available once your event is marked as completed.
              </p>
            )}
          </section>

          <section className="rounded-box border border-base-300 bg-base-100 p-5 shadow-sm">
            <h2 className="font-serif text-lg font-semibold text-base-content">Catering partner</h2>
            <div className="mt-3 text-sm text-base-content/70">
              <p className="font-medium text-base-content">{managerName}</p>
              {booking.managerName && booking.businessName && booking.managerName !== booking.businessName ? (
                <p className="mt-1">Manager: {booking.managerName}</p>
              ) : null}
              <p className="mt-2 text-xs text-base-content/55">
                Last updated {formatDateTime(booking.updatedAt)}
              </p>
            </div>
          </section>
        </div>
      </div>

      <BookingReview bookingId={bookingId} booking={booking} />

      {reportOpen ? (
        <ReportIssueModal
          booking={booking}
          onReported={() => setReported(true)}
          onClose={() => setReportOpen(false)}
        />
      ) : null}

      <ConfirmDialog
        open={confirmOpen}
        title="Cancel this booking?"
        message={`This will cancel your request for ${packageName}. This action cannot be undone.`}
        confirmLabel="Cancel booking"
        cancelLabel="Keep booking"
        loading={cancelling}
        onConfirm={handleCancel}
        onCancel={() => setConfirmOpen(false)}
      />
    </div>
  );
}
