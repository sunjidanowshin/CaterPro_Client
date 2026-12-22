"use client";

import { useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { toast } from "sonner";
import BookingDetailModal from "@/components/dashboard/BookingDetailModal";
import ReportIssueModal from "@/components/dashboard/ReportIssueModal";
import ConfirmDialog from "@/components/ui/ConfirmDialog";
import EmptyState from "@/components/ui/EmptyState";
import Icon from "@/components/ui/Icon";
import SmartImage from "@/components/ui/SmartImage";
import PageHeader from "@/components/ui/PageHeader";
import StatusBadge from "@/components/ui/StatusBadge";
import { BookingCardSkeleton } from "@/components/ui/Skeleton";
import { apiFetch } from "@/lib/api";
import {
  formatCurrency,
  formatDate,
  getBookingPackageName,
  getCategoryImage,
  getEntity,
  getEntityId,
  getItems,
  titleCase,
} from "@/lib/format";

const FILTERS = [
  { value: "all", label: "All requests" },
  { value: "pending", label: "Pending" },
  { value: "confirmed", label: "Confirmed" },
  { value: "completed", label: "Completed" },
  { value: "closed", label: "Rejected / Cancelled" },
];

function matchesFilter(booking, filter) {
  if (filter === "all") {
    return true;
  }

  if (filter === "closed") {
    return ["rejected", "cancelled"].includes(booking.status);
  }

  return booking.status === filter;
}

export default function ManagerBookings() {
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [filter, setFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [detailBooking, setDetailBooking] = useState(null);
  const [reportBooking, setReportBooking] = useState(null);
  const [reportedIds, setReportedIds] = useState([]);
  const [actionTarget, setActionTarget] = useState(null);
  const [actionLoading, setActionLoading] = useState(false);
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

        setError(fetchError.message || "Could not load booking requests.");
        toast.error(fetchError.message || "Could not load booking requests.");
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

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();

    return bookings.filter((booking) => {
      if (!matchesFilter(booking, filter)) {
        return false;
      }

      if (!query) {
        return true;
      }

      return [booking.packageName, booking.customerName, booking.customerEmail, booking.eventType]
        .filter(Boolean)
        .some((value) => String(value).toLowerCase().includes(query));
    });
  }, [bookings, filter, search]);

  const pendingCount = bookings.filter((booking) => booking.status === "pending").length;

  async function handleAction() {
    if (!actionTarget) {
      return;
    }

    const { booking, type } = actionTarget;
    const bookingId = getEntityId(booking);
    setActionLoading(true);

    try {
      const response = await apiFetch(`/bookings/${bookingId}/${type}`, {
        method: "PATCH",
      });
      const updated = getEntity(response, "booking");

      setBookings((current) =>
        current.map((item) =>
          getEntityId(item) === bookingId
            ? updated?.id
              ? updated
              : { ...item, status: type === "accept" ? "confirmed" : "rejected" }
            : item,
        ),
      );
      setActionTarget(null);

      if (detailBooking && getEntityId(detailBooking) === bookingId) {
        setDetailBooking(
          updated?.id
            ? updated
            : {
                ...detailBooking,
                status: type === "accept" ? "confirmed" : "rejected",
              },
        );
      }

      toast.success(
        type === "accept" ? "Booking accepted successfully." : "Booking request rejected.",
      );
    } catch (actionError) {
      toast.error(
        actionError.message ||
          (type === "accept"
            ? "Could not accept this booking."
            : "Could not reject this booking."),
      );
    } finally {
      setActionLoading(false);
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Manager dashboard"
        title="Booking requests"
        description="Review new catering requests from customers and accept or reject pending bookings."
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

      {pendingCount > 0 && !loading ? (
        <div className="flex flex-wrap items-center gap-3 rounded-box border border-secondary/40 bg-secondary/10 p-4">
          <span className="flex h-9 w-9 items-center justify-center rounded-full bg-secondary/25 text-primary">
            <Icon name="clock" className="h-4 w-4" />
          </span>
          <p className="text-sm font-medium text-base-content">
            You have {pendingCount} pending {pendingCount === 1 ? "request" : "requests"} waiting
            for a response.
          </p>
          {filter !== "pending" ? (
            <button
              type="button"
              onClick={() => setFilter("pending")}
              className="btn btn-primary btn-xs ml-auto font-medium"
            >
              Review pending
            </button>
          ) : null}
        </div>
      ) : null}

      <div className="rounded-box border border-base-300 bg-base-100 p-4 shadow-sm sm:p-5">
        <div className="grid gap-3 sm:grid-cols-[1.5fr_1fr]">
          <div>
            <label
              htmlFor="manager-booking-search"
              className="mb-1 block text-xs font-semibold uppercase tracking-wide text-base-content/55"
            >
              Search requests
            </label>
            <div className="relative">
              <Icon
                name="search"
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-base-content/40"
              />
              <input
                id="manager-booking-search"
                type="search"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search by customer, package, or event..."
                className="input input-primary w-full pl-9"
              />
            </div>
          </div>
          <div className="flex items-end">
            <button
              type="button"
              onClick={() => {
                setSearch("");
                setFilter("all");
              }}
              disabled={!search.trim() && filter === "all"}
              className="btn btn-ghost w-full font-medium sm:w-auto"
            >
              Clear filters
            </button>
          </div>
        </div>

        <div className="mt-4 flex flex-wrap gap-2 border-t border-base-300 pt-4">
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
            </button>
          ))}
        </div>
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
          title="Could not load booking requests"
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
          title={bookings.length === 0 ? "No booking requests yet" : "No requests in this view"}
          description={
            bookings.length === 0
              ? "When customers request one of your packages, their requests will appear here for you to review."
              : "Try another status tab or clear your search."
          }
          actionLabel={bookings.length === 0 ? undefined : "Show all requests"}
          onAction={
            bookings.length === 0
              ? undefined
              : () => {
                  setSearch("");
                  setFilter("all");
                }
          }
        />
      ) : (
        <div className="space-y-4">
          <AnimatePresence initial={false}>
            {filtered.map((booking, index) => {
              const bookingId = getEntityId(booking);
              const reported = reportedIds.includes(bookingId);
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
                          Requested {formatDate(booking.createdAt)}
                        </span>
                      </div>

                      <div className="mt-4 flex flex-wrap justify-end gap-2 border-t border-base-300 pt-4">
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
                        {booking.status === "pending" ? (
                          <>
                            <button
                              type="button"
                              onClick={() => setActionTarget({ booking, type: "reject" })}
                              className="btn btn-outline btn-error btn-sm font-medium"
                            >
                              Reject
                            </button>
                            <button
                              type="button"
                              onClick={() => setActionTarget({ booking, type: "accept" })}
                              className="btn btn-primary btn-sm font-medium"
                            >
                              <Icon name="check" className="h-4 w-4" />
                              Accept request
                            </button>
                          </>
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
              {detailBooking.status === "pending" ? (
                <>
                  <button
                    type="button"
                    onClick={() => setActionTarget({ booking: detailBooking, type: "reject" })}
                    className="btn btn-outline btn-error btn-sm font-medium"
                  >
                    Reject request
                  </button>
                  <button
                    type="button"
                    onClick={() => setActionTarget({ booking: detailBooking, type: "accept" })}
                    className="btn btn-primary btn-sm font-medium"
                  >
                    Accept request
                  </button>
                </>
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
        open={Boolean(actionTarget)}
        title={actionTarget?.type === "accept" ? "Accept this booking?" : "Reject this booking?"}
        message={
          actionTarget?.type === "accept"
            ? `Accept ${actionTarget?.booking?.customerName || "the customer"}'s request for ${
                actionTarget ? getBookingPackageName(actionTarget.booking) : "this package"
              }? You can then update the event progress from Confirmed Events.`
            : `Reject ${
                actionTarget?.booking?.customerName || "the customer"
              }'s request for ${
                actionTarget ? getBookingPackageName(actionTarget.booking) : "this package"
              }? This action cannot be undone.`
        }
        confirmLabel={actionTarget?.type === "accept" ? "Accept booking" : "Reject booking"}
        tone={actionTarget?.type === "accept" ? "primary" : "error"}
        loading={actionLoading}
        onConfirm={handleAction}
        onCancel={() => {
          if (!actionLoading) {
            setActionTarget(null);
          }
        }}
      />
    </div>
  );
}
