"use client";

import { useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { toast } from "sonner";
import BookingDetailModal from "@/components/dashboard/BookingDetailModal";
import BookingStatusTracker from "@/components/dashboard/BookingStatusTracker";
import ReportIssueModal from "@/components/dashboard/ReportIssueModal";
import ConfirmDialog from "@/components/ui/ConfirmDialog";
import EmptyState from "@/components/ui/EmptyState";
import Icon from "@/components/ui/Icon";
import SmartImage from "@/components/ui/SmartImage";
import PageHeader from "@/components/ui/PageHeader";
import StatCard from "@/components/ui/StatCard";
import StatusBadge from "@/components/ui/StatusBadge";
import { BookingCardSkeleton, StatCardSkeleton } from "@/components/ui/Skeleton";
import { apiFetch } from "@/lib/api";
import {
  formatCurrency,
  formatDate,
  formatDateTime,
  getBookingPackageName,
  getCategoryImage,
  getEntity,
  getEntityId,
  getItems,
  titleCase,
} from "@/lib/format";

const ACTIVE_STATUSES = ["confirmed", "preparation", "in_progress"];

const NEXT_ACTIONS = {
  confirmed: {
    status: "preparation",
    label: "Mark as preparation",
    title: "Start preparation?",
    message:
      "This marks the booking as being prepared so the customer can follow progress. You can move it to In Progress and Completed afterwards.",
  },
  preparation: {
    status: "in_progress",
    label: "Start event",
    title: "Start this event?",
    message:
      "This marks the event as in progress. Once the catering service is finished, you can mark the booking as completed.",
  },
  in_progress: {
    status: "completed",
    label: "Mark completed",
    title: "Mark this event completed?",
    message:
      "This marks the confirmed event as completed. This action cannot be undone.",
  },
};

const VIEWS = [
  { value: "active", label: "Active events" },
  { value: "completed", label: "Completed" },
];

export default function ManagerEvents() {
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [view, setView] = useState("active");
  const [detailBooking, setDetailBooking] = useState(null);
  const [reportBooking, setReportBooking] = useState(null);
  const [reportedIds, setReportedIds] = useState([]);
  const [statusTarget, setStatusTarget] = useState(null);
  const [updating, setUpdating] = useState(false);
  const [reloadToken, setReloadToken] = useState(0);

  useEffect(() => {
    const controller = new AbortController();

    async function loadBookings() {
      try {
        const response = await apiFetch("/manager/bookings?limit=100", {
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

        setError(fetchError.message || "Could not load your confirmed events.");
        toast.error(fetchError.message || "Could not load your confirmed events.");
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    loadBookings();
    return () => controller.abort();
  }, [reloadToken]);

  function markReported(bookingId) {
    if (!bookingId) {
      return;
    }

    setReportedIds((current) =>
      current.includes(bookingId) ? current : [...current, bookingId],
    );
  }

  const activeEvents = useMemo(
    () =>
      bookings
        .filter((booking) => ACTIVE_STATUSES.includes(booking.status))
        .sort((a, b) => new Date(a.eventDate || 0) - new Date(b.eventDate || 0)),
    [bookings],
  );
  const completedEvents = useMemo(
    () =>
      bookings
        .filter((booking) => booking.status === "completed")
        .sort((a, b) => new Date(b.completedAt || b.eventDate || 0) - new Date(a.completedAt || a.eventDate || 0)),
    [bookings],
  );

  const visibleEvents = view === "active" ? activeEvents : completedEvents;
  const completedWithoutPayment = completedEvents.filter(
    (booking) => booking.paymentStatus !== "paid",
  );

  async function handleAdvanceStatus() {
    if (!statusTarget) {
      return;
    }

    const bookingId = getEntityId(statusTarget);
    const action = NEXT_ACTIONS[statusTarget.status];

    if (!action) {
      return;
    }

    setUpdating(true);

    try {
      const response = await apiFetch(`/bookings/${bookingId}/status`, {
        method: "PATCH",
        body: { status: action.status },
      });
      const updated = getEntity(response, "booking");

      setBookings((current) =>
        current.map((booking) =>
          getEntityId(booking) === bookingId
            ? updated?.id
              ? updated
              : { ...booking, status: action.status }
            : booking,
        ),
      );

      if (detailBooking && getEntityId(detailBooking) === bookingId) {
        setDetailBooking(
          updated?.id ? updated : { ...detailBooking, status: action.status },
        );
      }

      setStatusTarget(null);
      toast.success(`Booking moved to ${titleCase(action.status)}.`);
    } catch (updateError) {
      toast.error(updateError.message || "Could not update this booking's status.");
    } finally {
      setUpdating(false);
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Manager dashboard"
        title="Confirmed events"
        description="Manage accepted bookings through preparation, in-progress, and completed stages."
        action={
          <button
            type="button"
            onClick={() => {
              setLoading(true);
              setError("");
              setReloadToken((value) => value + 1);
            }}
            className="btn btn-outline btn-primary btn-sm font-medium"
          >
            <Icon name="refresh" className="h-4 w-4" />
            Refresh
          </button>
        }
      />

      <div className="grid gap-4 sm:grid-cols-3">
        {loading ? (
          Array.from({ length: 3 }).map((_, index) => <StatCardSkeleton key={index} />)
        ) : (
          <>
            <StatCard
              label="Active confirmed events"
              value={activeEvents.length}
              icon="calendar"
              accent="info"
              hint="Confirmed, preparing, or in progress"
            />
            <StatCard
              label="Completed events"
              value={completedEvents.length}
              icon="check"
              accent="success"
              hint="Finished catering services"
            />
            <StatCard
              label="Completed awaiting payment"
              value={completedWithoutPayment.length}
              icon="wallet"
              accent="warning"
              hint="Payment has not been marked paid"
            />
          </>
        )}
      </div>

      <div className="flex flex-wrap gap-2">
        {VIEWS.map((item) => (
          <button
            key={item.value}
            type="button"
            onClick={() => setView(item.value)}
            className={`btn btn-sm font-medium ${
              view === item.value ? "btn-primary" : "btn-outline border-base-300"
            }`}
          >
            {item.label}
            <span className="badge badge-sm border-none bg-base-100/20">
              {item.value === "active" ? activeEvents.length : completedEvents.length}
            </span>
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
          title="Could not load confirmed events"
          description={error}
          actionLabel="Try again"
          onAction={() => {
            setLoading(true);
            setError("");
            setReloadToken((value) => value + 1);
          }}
        />
      ) : visibleEvents.length === 0 ? (
        <EmptyState
          icon="shield"
          title={view === "active" ? "No active confirmed events" : "No completed events yet"}
          description={
            view === "active"
              ? "Accept pending booking requests from the Booking Requests page to start managing confirmed events here."
              : "Completed events will appear here once you mark an in-progress event as completed."
          }
          actionLabel={view === "active" ? "Review booking requests" : undefined}
          actionHref={view === "active" ? "/dashboard/manager/bookings" : undefined}
        />
      ) : (
        <div className="space-y-4">
          <AnimatePresence initial={false}>
            {visibleEvents.map((booking, index) => {
              const bookingId = getEntityId(booking);
              const reported = reportedIds.includes(bookingId);
              const action = NEXT_ACTIONS[booking.status];
              const image = booking.packageImage || getCategoryImage(booking.packageCategory);
              const imageFallback = getCategoryImage(booking.packageCategory);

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
                  <div className="flex flex-col gap-5 sm:flex-row">
                    <div className="aspect-[16/10] w-full shrink-0 overflow-hidden rounded-box bg-base-200 sm:w-40">
                      <SmartImage
                        src={image}
                        fallbackSrc={imageFallback}
                        alt={getBookingPackageName(booking)}
                        icon="utensils"
                        iconClassName="h-8 w-8 opacity-60"
                      />
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <h2 className="font-serif text-xl font-semibold text-base-content">
                              {getBookingPackageName(booking)}
                            </h2>
                            <StatusBadge status={booking.status} />
                          </div>
                          <p className="mt-1.5 text-sm text-base-content/60">
                            {booking.eventType || "Event"} &middot; {formatDate(booking.eventDate)}
                          </p>
                        </div>
                        <div className="text-left sm:text-right">
                          <p className="text-xs uppercase tracking-wide text-base-content/50">
                            Booking total
                          </p>
                          <p className="text-lg font-semibold text-primary">
                            {formatCurrency(booking.totalAmount)}
                          </p>
                          <p className="text-xs text-base-content/55">
                            Payment: {titleCase(booking.paymentStatus || "pending")}
                          </p>
                        </div>
                      </div>

                      <div className="mt-3 grid gap-2 text-sm text-base-content/65 sm:grid-cols-2">
                        <span className="flex items-center gap-1.5">
                          <Icon name="user" className="h-4 w-4 shrink-0 text-secondary" />
                          {booking.customerName || "Customer"}
                          {booking.customerEmail ? ` · ${booking.customerEmail}` : ""}
                        </span>
                        <span className="flex items-center gap-1.5">
                          <Icon name="users" className="h-4 w-4 shrink-0 text-secondary" />
                          {booking.guests || 0} guests
                        </span>
                        <span className="flex items-center gap-1.5">
                          <Icon name="mapPin" className="h-4 w-4 shrink-0 text-secondary" />
                          {booking.location || "Location not set"}
                        </span>
                        <span className="flex items-center gap-1.5">
                          <Icon name="clock" className="h-4 w-4 shrink-0 text-secondary" />
                          {booking.status === "completed"
                            ? `Completed ${formatDateTime(booking.completedAt)}`
                            : `Accepted ${formatDate(booking.acceptedAt || booking.updatedAt)}`}
                        </span>
                      </div>

                      <div className="mt-5 border-t border-base-300 pt-5">
                        <BookingStatusTracker status={booking.status} />
                      </div>

                      <div className="mt-5 flex flex-wrap justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => setDetailBooking(booking)}
                          className="btn btn-ghost btn-sm font-medium"
                        >
                          <Icon name="eye" className="h-4 w-4" />
                          View details
                        </button>
                        <button
                          type="button"
                          onClick={() => setReportBooking(booking)}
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
                        {action ? (
                          <button
                            type="button"
                            onClick={() => setStatusTarget(booking)}
                            className="btn btn-primary btn-sm font-medium"
                          >
                            <Icon name="arrowRight" className="h-4 w-4" />
                            {action.label}
                          </button>
                        ) : null}
                      </div>
                    </div>
                  </div>
                </motion.article>
              );
            })}
          </AnimatePresence>
        </div>
      )}

      {detailBooking ? (
        <BookingDetailModal
          booking={detailBooking}
          onClose={() => setDetailBooking(null)}
          footer={
            <>
              <button
                type="button"
                onClick={() => setDetailBooking(null)}
                className="btn btn-ghost btn-sm font-medium"
              >
                Close
              </button>
              <button
                type="button"
                onClick={() => setReportBooking(detailBooking)}
                disabled={reportedIds.includes(getEntityId(detailBooking))}
                className={`btn btn-sm font-medium ${
                  reportedIds.includes(getEntityId(detailBooking))
                    ? "btn-outline border-success/40 text-success"
                    : "btn-outline border-base-300"
                }`}
              >
                <Icon
                  name={
                    reportedIds.includes(getEntityId(detailBooking)) ? "check" : "flag"
                  }
                  className="h-4 w-4"
                />
                {reportedIds.includes(getEntityId(detailBooking))
                  ? "Report submitted"
                  : "Report an issue"}
              </button>
              {NEXT_ACTIONS[detailBooking.status] ? (
                <button
                  type="button"
                  onClick={() => setStatusTarget(detailBooking)}
                  className="btn btn-primary btn-sm font-medium"
                >
                  {NEXT_ACTIONS[detailBooking.status].label}
                </button>
              ) : null}
            </>
          }
        />
      ) : null}

      {reportBooking ? (
        <ReportIssueModal
          booking={reportBooking}
          onReported={markReported}
          onClose={() => setReportBooking(null)}
        />
      ) : null}

      <ConfirmDialog
        open={Boolean(statusTarget)}
        title={statusTarget ? NEXT_ACTIONS[statusTarget.status]?.title : "Update booking status?"}
        message={
          statusTarget ? NEXT_ACTIONS[statusTarget.status]?.message : "Update this booking?"
        }
        confirmLabel={
          statusTarget
            ? `Move to ${titleCase(NEXT_ACTIONS[statusTarget.status]?.status || "")}`
            : "Confirm"
        }
        tone="primary"
        loading={updating}
        onConfirm={handleAdvanceStatus}
        onCancel={() => {
          if (!updating) {
            setStatusTarget(null);
          }
        }}
      />
    </div>
  );
}
