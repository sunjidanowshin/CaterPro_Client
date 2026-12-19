"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { toast } from "sonner";
import PaymentDetailModal from "@/components/payments/PaymentDetailModal";
import PaymentStatusBadge from "@/components/payments/PaymentStatusBadge";
import EmptyState from "@/components/ui/EmptyState";
import Icon from "@/components/ui/Icon";
import PageHeader from "@/components/ui/PageHeader";
import StatCard from "@/components/ui/StatCard";
import StatusBadge from "@/components/ui/StatusBadge";
import { StatCardSkeleton, TableSkeleton } from "@/components/ui/Skeleton";
import { apiFetch } from "@/lib/api";
import {
  formatCurrency,
  formatDate,
  getBookingPackageName,
  getEntityId,
  getItems,
} from "@/lib/format";
import {
  enrichPaymentPackageNames,
  getPaymentAmount,
  getPaymentCustomerName,
  getPaymentDate,
  getPaymentPackageName,
  getPaymentReference,
  getPaymentStatus,
  isPaidPayment,
} from "@/lib/payments";
import {
  deriveAwaitingPayment,
  getAwaitingPaymentList,
  getStats,
} from "@/lib/stats";

export default function ManagerPayments() {
  const [payments, setPayments] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [awaitingFromStats, setAwaitingFromStats] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [selectedId, setSelectedId] = useState("");
  const [reloadToken, setReloadToken] = useState(0);

  useEffect(() => {
    const controller = new AbortController();

    async function loadPayments() {
      setLoading(true);
      setError("");

      const [paymentsResult, bookingsResult, statsResult] = await Promise.allSettled([
        apiFetch("/payments/manager", { signal: controller.signal }),
        apiFetch("/manager/bookings?limit=100", { signal: controller.signal }),
        apiFetch("/stats/manager", { signal: controller.signal }),
      ]);

      if (controller.signal.aborted) {
        return;
      }

      if (paymentsResult.status === "fulfilled") {
        const paymentsWithNames = await enrichPaymentPackageNames(
          getItems(paymentsResult.value),
          { signal: controller.signal },
        );
        if (controller.signal.aborted) {
          return;
        }
        setPayments(paymentsWithNames);
      } else {
        setPayments([]);
      }

      if (bookingsResult.status === "fulfilled") {
        setBookings(getItems(bookingsResult.value));
      } else {
        setBookings([]);
      }

      if (statsResult.status === "fulfilled") {
        setAwaitingFromStats(getAwaitingPaymentList(getStats(statsResult.value)));
      } else {
        setAwaitingFromStats([]);
      }

      if (paymentsResult.status === "rejected") {
        const fetchError = paymentsResult.reason;
        if (fetchError?.name === "AbortError") {
          return;
        }
        const message = fetchError?.message || "Could not load payment records.";
        setError(message);
        toast.error(message);
      }

      setLoading(false);
    }

    loadPayments();
    return () => controller.abort();
  }, [reloadToken]);

  const awaitingPayment = useMemo(() => {
    if (awaitingFromStats.length > 0) {
      return awaitingFromStats;
    }
    return deriveAwaitingPayment(bookings);
  }, [awaitingFromStats, bookings]);

  const summary = useMemo(() => {
    const paidPayments = payments.filter(isPaidPayment);
    const paidFromPayments = paidPayments.reduce(
      (sum, payment) => sum + getPaymentAmount(payment),
      0,
    );
    const paidBookingTotal = bookings
      .filter((booking) => booking.paymentStatus === "paid")
      .reduce((sum, booking) => sum + (Number(booking.totalAmount) || 0), 0);

    const pendingPayments = payments.filter((payment) => {
      const status = String(getPaymentStatus(payment)).toLowerCase();
      return (
        status.includes("pending") ||
        status.includes("processing") ||
        status === "unpaid" ||
        status === "requires_payment"
      );
    });
    const pendingFromPayments = pendingPayments.reduce(
      (sum, payment) => sum + getPaymentAmount(payment),
      0,
    );
    const awaitingTotal = awaitingPayment.reduce(
      (sum, booking) => sum + (Number(booking.totalAmount) || 0),
      0,
    );

    return {
      totalReceived: paidFromPayments || paidBookingTotal,
      pendingTotal: pendingFromPayments || awaitingTotal,
      successfulCount: paidPayments.length || bookings.filter((b) => b.paymentStatus === "paid").length,
    };
  }, [payments, bookings, awaitingPayment]);

  const records = [...payments].sort(
    (a, b) => new Date(getPaymentDate(b) || 0) - new Date(getPaymentDate(a) || 0),
  );

  return (
    <div className="space-y-7">
      <PageHeader
        eyebrow="Manager dashboard"
        title="Payments"
        description="Track payments received for your events, review transactions, and follow up on completed events awaiting payment."
        action={
          <Link href="/dashboard/manager/bookings" className="btn btn-outline btn-primary btn-sm font-medium">
            <Icon name="calendar" className="h-4 w-4" />
            Booking requests
          </Link>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {loading ? (
          Array.from({ length: 4 }).map((_, index) => <StatCardSkeleton key={index} />)
        ) : (
          <>
            <StatCard
              label="Total received"
              value={formatCurrency(summary.totalReceived)}
              icon="wallet"
              accent="success"
              hint="From verified paid events"
            />
            <StatCard
              label="Pending payments"
              value={formatCurrency(summary.pendingTotal)}
              icon="clock"
              accent="warning"
              hint="Awaiting customer payment"
            />
            <StatCard
              label="Successful transactions"
              value={summary.successfulCount}
              icon="check"
              accent="primary"
              hint="Paid payment records"
            />
            <StatCard
              label="Awaiting payment"
              value={awaitingPayment.length}
              icon="calendar"
              accent="info"
              hint="Completed events not yet paid"
            />
          </>
        )}
      </div>

      <section className="rounded-box border border-base-300 bg-base-100 p-5 shadow-sm sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-serif text-xl font-semibold text-base-content">
              Awaiting payment
            </h2>
            <p className="mt-1 text-sm text-base-content/60">
              Completed events that still need a customer payment.
            </p>
          </div>
          <span className="badge badge-warning border-none font-medium">
            {awaitingPayment.length} awaiting
          </span>
        </div>

        {loading ? (
          <div className="mt-5 space-y-3">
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
            No completed events are awaiting payment right now.
          </p>
        ) : (
          <div className="mt-5 grid gap-3 md:grid-cols-2">
            {awaitingPayment.map((booking, index) => (
              <div
                key={getEntityId(booking) || index}
                className="rounded-box border border-base-300 bg-base-100 p-4"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="font-semibold text-base-content">
                      {getBookingPackageName(booking)}
                    </p>
                    <p className="mt-1 text-sm text-base-content/60">
                      {booking.customerName || booking.customer?.name || "Customer"} &middot;{" "}
                      {formatDate(booking.eventDate || booking.createdAt)}
                    </p>
                  </div>
                  <PaymentStatusBadge booking={booking} />
                </div>
                <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-base-300 pt-3 text-sm">
                  <span className="font-semibold text-primary">
                    {formatCurrency(booking.totalAmount)}
                  </span>
                  <span className="text-xs text-base-content/50">
                    {booking.guests || 0} guests
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {loading ? (
        <TableSkeleton rows={4} columns={5} />
      ) : error ? (
        <EmptyState
          icon="alert"
          title="Could not load payments"
          description={error}
          actionLabel="Try again"
          onAction={() => {
            setLoading(true);
            setError("");
            setReloadToken((value) => value + 1);
          }}
        />
      ) : records.length === 0 ? (
        <EmptyState
          icon="wallet"
          title="No payment records yet"
          description="Payments will appear here once customers pay for their completed events."
        />
      ) : (
        <div className="overflow-hidden rounded-box border border-base-300 bg-base-100 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-base-300 bg-base-200/40 px-4 py-3">
            <p className="text-sm font-semibold text-base-content">Payment records</p>
            <Link href="/dashboard/manager/bookings" className="btn btn-ghost btn-xs font-medium">
              Review bookings
              <Icon name="arrowRight" className="h-3.5 w-3.5" />
            </Link>
          </div>
          <div className="overflow-x-auto">
            <table className="table min-w-[760px]">
              <thead>
                <tr className="text-xs uppercase tracking-wide text-base-content/55">
                  <th>Booking</th>
                  <th>Customer</th>
                  <th>Date</th>
                  <th className="text-right">Amount</th>
                  <th>Status</th>
                  <th className="text-right">Details</th>
                </tr>
              </thead>
              <tbody>
                {records.map((payment, index) => {
                  const paymentId = getEntityId(payment);
                  return (
                    <tr key={paymentId || index} className="hover:bg-base-200/40">
                      <td>
                        <p className="font-medium text-base-content">
                          {getPaymentPackageName(payment)}
                        </p>
                        <p className="mt-0.5 font-mono text-[0.7rem] text-base-content/50">
                          {getPaymentReference(payment) || "—"}
                        </p>
                      </td>
                      <td className="text-sm text-base-content/75">
                        {getPaymentCustomerName(payment)}
                      </td>
                      <td className="whitespace-nowrap text-sm text-base-content/70">
                        {formatDate(getPaymentDate(payment))}
                      </td>
                      <td className="whitespace-nowrap text-right font-semibold text-primary">
                        {formatCurrency(getPaymentAmount(payment))}
                      </td>
                      <td>
                        <StatusBadge status={getPaymentStatus(payment)} />
                      </td>
                      <td className="text-right">
                        <button
                          type="button"
                          onClick={() => setSelectedId(paymentId)}
                          disabled={!paymentId}
                          className="btn btn-ghost btn-xs font-medium text-primary"
                        >
                          <Icon name="eye" className="h-3.5 w-3.5" />
                          View
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <PaymentDetailModal
        open={Boolean(selectedId)}
        paymentId={selectedId}
        onClose={() => setSelectedId("")}
        title="Payment details"
      />
    </div>
  );
}
