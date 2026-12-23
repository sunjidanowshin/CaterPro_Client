"use client";

import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import BookingDetailModal from "@/components/dashboard/BookingDetailModal";
import EmptyState from "@/components/ui/EmptyState";
import Icon from "@/components/ui/Icon";
import PageHeader from "@/components/ui/PageHeader";
import Pagination from "@/components/ui/Pagination";
import StatusBadge from "@/components/ui/StatusBadge";
import { TableSkeleton } from "@/components/ui/Skeleton";
import { apiFetch, buildQuery } from "@/lib/api";
import {
  formatCurrency,
  formatDate,
  getBookingFlagged,
  getBookingPackageName,
  getEntityId,
  getItems,
} from "@/lib/format";

const PAGE_SIZE = 10;

const STATUS_OPTIONS = [
  { value: "pending", label: "Pending" },
  { value: "confirmed", label: "Confirmed" },
  { value: "preparation", label: "Preparation" },
  { value: "in_progress", label: "In progress" },
  { value: "completed", label: "Completed" },
  { value: "rejected", label: "Rejected" },
  { value: "cancelled", label: "Cancelled" },
];

const PAYMENT_OPTIONS = [
  { value: "pending", label: "Pending" },
  { value: "paid", label: "Paid" },
  { value: "failed", label: "Failed" },
  { value: "refunded", label: "Refunded" },
];

export default function AdminBookings() {
  const [bookings, setBookings] = useState([]);
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [paymentFilter, setPaymentFilter] = useState("");
  const [managerFilter, setManagerFilter] = useState("");
  const [managers, setManagers] = useState([]);
  const [eventDate, setEventDate] = useState("");
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [pages, setPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reloadToken, setReloadToken] = useState(0);
  const [detailBooking, setDetailBooking] = useState(null);
  const [flaggingId, setFlaggingId] = useState("");

  useEffect(() => {
    const timer = setTimeout(() => {
      const nextSearch = search.trim();

      if (nextSearch !== debouncedSearch) {
        setDebouncedSearch(nextSearch);
        setPage(1);
        setLoading(true);
        setError("");
      }
    }, 350);

    return () => clearTimeout(timer);
  }, [search, debouncedSearch]);

  useEffect(() => {
    const controller = new AbortController();

    async function loadManagers() {
      try {
        const response = await apiFetch("/admin/managers", {
          signal: controller.signal,
        });

        if (!controller.signal.aborted) {
          setManagers(getItems(response));
        }
      } catch {
        if (!controller.signal.aborted) {
          setManagers([]);
        }
      }
    }

    loadManagers();
    return () => controller.abort();
  }, []);

  const query = buildQuery({
    search: debouncedSearch,
    status: statusFilter,
    paymentStatus: paymentFilter,
    managerId: managerFilter,
    eventDate,
    page,
    limit: PAGE_SIZE,
  });

  useEffect(() => {
    const controller = new AbortController();

    async function loadBookings() {
      try {
        const response = await apiFetch(`/admin/bookings${query}`, {
          signal: controller.signal,
        });

        if (controller.signal.aborted) {
          return;
        }

        const items = getItems(response);
        const responseTotal = Number(response?.total ?? items.length);
        const responsePages = Number(
          response?.pages ?? Math.max(1, Math.ceil(responseTotal / PAGE_SIZE)),
        );

        setBookings(items);
        setTotal(responseTotal);
        setPages(Math.max(1, responsePages));
      } catch (fetchError) {
        if (fetchError?.name === "AbortError" || controller.signal.aborted) {
          return;
        }

        setBookings([]);
        setTotal(0);
        setPages(1);
        setError(fetchError.message || "Could not load bookings.");
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    loadBookings();
    return () => controller.abort();
  }, [query, reloadToken]);

  const hasFilters = Boolean(
    search.trim() ||
      statusFilter ||
      paymentFilter ||
      managerFilter ||
      eventDate ||
      page !== 1,
  );

  function refresh() {
    setLoading(true);
    setError("");
    setReloadToken((value) => value + 1);
  }

  function clearFilters() {
    const changed = Boolean(
      debouncedSearch ||
        statusFilter ||
        paymentFilter ||
        managerFilter ||
        eventDate ||
        page !== 1,
    );

    setSearch("");
    setDebouncedSearch("");
    setStatusFilter("");
    setPaymentFilter("");
    setManagerFilter("");
    setEventDate("");
    setPage(1);
    setLoading(changed);
    setError("");
  }

  async function handleToggleFlag(booking) {
    const id = getEntityId(booking);

    if (!id || flaggingId) {
      return;
    }

    const currentlyFlagged = getBookingFlagged(booking);
    const nextFlagged = !currentlyFlagged;
    setFlaggingId(id);

    try {
      const response = await apiFetch(`/admin/bookings/${id}/flag`, {
        method: "PATCH",
        body: { flagged: nextFlagged },
      });
      const updated =
        response?.booking || response?.data?.booking || response?.data || null;
      const applyUpdate = (item) =>
        getEntityId(item) === id
          ? {
              ...item,
              ...(updated && typeof updated === "object" ? updated : {}),
              flagged: nextFlagged,
            }
          : item;

      setBookings((current) => current.map(applyUpdate));
      setDetailBooking((current) =>
        current && getEntityId(current) === id ? applyUpdate(current) : current,
      );
      toast.success(
        nextFlagged
          ? "Booking flagged for review."
          : "Booking flag removed.",
      );
    } catch (flagError) {
      toast.error(flagError.message || "Could not update the booking flag.");
    } finally {
      setFlaggingId("");
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Admin dashboard"
        title="All bookings"
        description="Filter and review every catering booking across all customers and managers."
        action={
          <button
            type="button"
            onClick={refresh}
            className="btn btn-outline btn-primary btn-sm font-medium"
          >
            <Icon name="refresh" className="h-4 w-4" />
            Refresh
          </button>
        }
      />

      <div className="rounded-box border border-base-300 bg-base-100 p-4 shadow-sm sm:p-5">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
          <div>
            <label
              htmlFor="admin-booking-search"
              className="mb-1 block text-xs font-semibold uppercase tracking-wide text-base-content/55"
            >
              Search bookings
            </label>
            <div className="relative">
              <Icon
                name="search"
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-base-content/40"
              />
              <input
                id="admin-booking-search"
                type="search"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Customer, email, or package..."
                className="input input-primary w-full pl-9"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="admin-booking-status"
              className="mb-1 block text-xs font-semibold uppercase tracking-wide text-base-content/55"
            >
              Booking status
            </label>
            <select
              id="admin-booking-status"
              value={statusFilter}
              onChange={(event) => {
                setStatusFilter(event.target.value);
                setPage(1);
                setLoading(true);
                setError("");
              }}
              className="select select-primary w-full"
            >
              <option value="">All statuses</option>
              {STATUS_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="admin-booking-payment"
              className="mb-1 block text-xs font-semibold uppercase tracking-wide text-base-content/55"
            >
              Payment status
            </label>
            <select
              id="admin-booking-payment"
              value={paymentFilter}
              onChange={(event) => {
                setPaymentFilter(event.target.value);
                setPage(1);
                setLoading(true);
                setError("");
              }}
              className="select select-primary w-full"
            >
              <option value="">All payments</option>
              {PAYMENT_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="admin-booking-manager"
              className="mb-1 block text-xs font-semibold uppercase tracking-wide text-base-content/55"
            >
              Catering manager
            </label>
            <select
              id="admin-booking-manager"
              value={managerFilter}
              onChange={(event) => {
                setManagerFilter(event.target.value);
                setPage(1);
                setLoading(true);
                setError("");
              }}
              className="select select-primary w-full"
            >
              <option value="">All managers</option>
              {managers.map((manager, index) => {
                const managerId = getEntityId(manager);
                const label =
                  manager.businessName ||
                  manager.name ||
                  manager.email ||
                  "Catering manager";

                return (
                  <option key={managerId || index} value={managerId || ""}>
                    {label}
                  </option>
                );
              })}
            </select>
          </div>

          <div>
            <label
              htmlFor="admin-booking-date"
              className="mb-1 block text-xs font-semibold uppercase tracking-wide text-base-content/55"
            >
              Event date
            </label>
            <input
              id="admin-booking-date"
              type="date"
              value={eventDate}
              onChange={(event) => {
                setEventDate(event.target.value);
                setPage(1);
                setLoading(true);
                setError("");
              }}
              className="input input-primary w-full"
            />
          </div>
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-base-300 pt-4">
          <p className="text-sm text-base-content/60" aria-live="polite">
            {loading
              ? "Loading bookings..."
              : error
                ? "Could not load bookings"
                : `Showing ${bookings.length} of ${total} ${total === 1 ? "booking" : "bookings"}`}
          </p>
          <button
            type="button"
            onClick={clearFilters}
            disabled={!hasFilters}
            className="btn btn-ghost btn-sm font-medium"
          >
            Clear filters
          </button>
        </div>
      </div>

      {loading ? (
        <TableSkeleton rows={6} columns={6} />
      ) : error ? (
        <EmptyState
          icon="alert"
          title="Could not load bookings"
          description={error}
          actionLabel="Try again"
          onAction={refresh}
        />
      ) : bookings.length === 0 ? (
        <EmptyState
          icon="calendar"
          title={hasFilters ? "No bookings match those filters" : "No bookings yet"}
          description={
            hasFilters
              ? "Try a different search, manager, status, payment status, or event date."
              : "Customer booking requests across all managers will appear here."
          }
          actionLabel={hasFilters ? "Clear filters" : undefined}
          onAction={hasFilters ? clearFilters : undefined}
        />
      ) : (
        <div className="overflow-hidden rounded-box border border-base-300 bg-base-100 shadow-sm">
          <div className="overflow-x-auto">
            <table className="table min-w-[980px]">
              <thead>
                <tr className="border-base-300 text-xs uppercase tracking-wide text-base-content/55">
                  <th>Customer</th>
                  <th>Package / Manager</th>
                  <th>Event</th>
                  <th>Amount</th>
                  <th>Status</th>
                  <th>Payment</th>
                  <th>
                    <span className="sr-only">Actions</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {bookings.map((booking, index) => (
                  <motion.tr
                    key={getEntityId(booking) || index}
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.2, delay: Math.min(index * 0.03, 0.15) }}
                    className="border-base-300"
                  >
                    <td>
                      <p className="font-semibold text-base-content">
                        {booking.customerName || "Customer"}
                      </p>
                      <p className="text-xs text-base-content/55">
                        {booking.customerEmail || "No email"}
                      </p>
                    </td>
                    <td>
                      <div className="flex flex-wrap items-center gap-1.5">
                        <p className="font-medium text-base-content">
                          {getBookingPackageName(booking)}
                        </p>
                        {getBookingFlagged(booking) ? (
                          <span className="badge badge-error badge-sm gap-1 border-none text-[10px] font-semibold">
                            <Icon name="flag" className="h-3 w-3" />
                            Flagged
                          </span>
                        ) : null}
                      </div>
                      <p className="text-xs text-base-content/55">
                        {booking.businessName || booking.managerName || "CaterPro partner"}
                      </p>
                    </td>
                    <td>
                      <p className="text-sm text-base-content">
                        {formatDate(booking.eventDate)}
                      </p>
                      <p className="text-xs text-base-content/55">
                        {booking.eventType || "Event"} &middot; {booking.guests || 0} guests
                      </p>
                    </td>
                    <td>
                      <p className="font-semibold text-primary">
                        {formatCurrency(booking.totalAmount)}
                      </p>
                      <p className="text-xs text-base-content/55">
                        Requested {formatDate(booking.createdAt)}
                      </p>
                    </td>
                    <td>
                      <StatusBadge status={booking.status} />
                    </td>
                    <td>
                      <StatusBadge status={booking.paymentStatus || "pending"} />
                    </td>
                    <td className="text-right">
                      <div className="flex justify-end gap-1">
                        <button
                          type="button"
                          onClick={() => handleToggleFlag(booking)}
                          disabled={flaggingId === getEntityId(booking)}
                          className={`btn btn-ghost btn-xs font-medium ${
                            getBookingFlagged(booking) ? "text-error" : ""
                          }`}
                          title={
                            getBookingFlagged(booking)
                              ? "Remove flag"
                              : "Flag booking for review"
                          }
                        >
                          {flaggingId === getEntityId(booking) ? (
                            <span className="loading loading-spinner loading-xs" />
                          ) : (
                            <Icon name="flag" className="h-4 w-4" />
                          )}
                          {getBookingFlagged(booking) ? "Unflag" : "Flag"}
                        </button>
                        <button
                          type="button"
                          onClick={() => setDetailBooking(booking)}
                          className="btn btn-ghost btn-xs font-medium"
                        >
                          <Icon name="eye" className="h-4 w-4" />
                          View
                        </button>
                      </div>
                    </td>
                  </motion.tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {!loading && !error && pages > 1 ? (
        <Pagination
          page={page}
          pages={pages}
          onChange={(nextPage) => {
            setPage(nextPage);
            setLoading(true);
            setError("");
          }}
        />
      ) : null}

      {detailBooking ? (
        <BookingDetailModal
          booking={detailBooking}
          onClose={() => setDetailBooking(null)}
          footer={
            <div className="flex flex-wrap justify-end gap-2">
              <button
                type="button"
                onClick={() => handleToggleFlag(detailBooking)}
                disabled={flaggingId === getEntityId(detailBooking)}
                className={`btn btn-sm font-medium ${
                  getBookingFlagged(detailBooking)
                    ? "btn-outline btn-error"
                    : "btn-outline border-base-300"
                }`}
              >
                <Icon name="flag" className="h-4 w-4" />
                {getBookingFlagged(detailBooking)
                  ? "Remove flag"
                  : "Flag booking"}
              </button>
              <button
                type="button"
                onClick={() => setDetailBooking(null)}
                className="btn btn-ghost btn-sm font-medium"
              >
                Close
              </button>
            </div>
          }
        />
      ) : null}
    </div>
  );
}
