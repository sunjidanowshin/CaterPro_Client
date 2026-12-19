"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { toast } from "sonner";
import PaymentDetailModal from "@/components/payments/PaymentDetailModal";
import EmptyState from "@/components/ui/EmptyState";
import Icon from "@/components/ui/Icon";
import PageHeader from "@/components/ui/PageHeader";
import StatCard from "@/components/ui/StatCard";
import StatusBadge from "@/components/ui/StatusBadge";
import { StatCardSkeleton, TableSkeleton } from "@/components/ui/Skeleton";
import { apiFetch } from "@/lib/api";
import { formatCurrency, formatDate, getEntityId, getItems } from "@/lib/format";
import {
  enrichPaymentPackageNames,
  getPaymentAmount,
  getPaymentDate,
  getPaymentPackageName,
  getPaymentReference,
  getPaymentStatus,
  isPaidPayment,
} from "@/lib/payments";

const FILTERS = [
  { value: "all", label: "All" },
  { value: "paid", label: "Paid" },
  { value: "pending", label: "Pending" },
  { value: "refunded", label: "Refunded" },
  { value: "failed", label: "Failed" },
];

function matchesFilter(payment, filter) {
  if (filter === "all") {
    return true;
  }

  const status = String(getPaymentStatus(payment)).toLowerCase();
  const paid = isPaidPayment(payment);

  if (filter === "paid") {
    return paid;
  }

  if (filter === "pending") {
    return ["pending", "unpaid", "processing", "requires_payment", "requires_payment_method", "requires_action"].includes(status);
  }

  if (filter === "refunded") {
    return status.includes("refund");
  }

  if (filter === "failed") {
    return ["failed", "canceled", "cancelled", "expired"].includes(status);
  }

  return true;
}

export default function CustomerPayments() {
  const [payments, setPayments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [filter, setFilter] = useState("all");
  const [selectedId, setSelectedId] = useState("");
  const [reloadToken, setReloadToken] = useState(0);

  useEffect(() => {
    const controller = new AbortController();

    async function loadPayments() {
      try {
        const response = await apiFetch("/payments/my", {
          signal: controller.signal,
        });

        if (controller.signal.aborted) {
          return;
        }

        const paymentsWithNames = await enrichPaymentPackageNames(
          getItems(response),
          { signal: controller.signal },
        );

        if (controller.signal.aborted) {
          return;
        }

        setPayments(paymentsWithNames);
      } catch (fetchError) {
        if (fetchError?.name === "AbortError" || controller.signal.aborted) {
          return;
        }

        setError(fetchError.message || "Could not load your payment history.");
        toast.error(fetchError.message || "Could not load your payment history.");
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    loadPayments();
    return () => controller.abort();
  }, [reloadToken]);

  const summary = useMemo(() => {
    let totalPaid = 0;
    let pendingCount = 0;
    let refundedCount = 0;

    for (const payment of payments) {
      if (isPaidPayment(payment)) {
        totalPaid += getPaymentAmount(payment);
      } else if (String(getPaymentStatus(payment)).toLowerCase().includes("pending")) {
        pendingCount += 1;
      }

      if (String(getPaymentStatus(payment)).toLowerCase().includes("refund")) {
        refundedCount += 1;
      }
    }

    return { totalPaid, pendingCount, refundedCount };
  }, [payments]);

  const filtered = payments.filter((payment) => matchesFilter(payment, filter));

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Customer dashboard"
        title="Payment history"
        description="Review every payment made for your CaterPro bookings and download-ready receipts."
        action={
          <Link href="/dashboard/customer/bookings" className="btn btn-outline btn-primary btn-sm font-medium">
            <Icon name="calendar" className="h-4 w-4" />
            My bookings
          </Link>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {loading ? (
          Array.from({ length: 4 }).map((_, index) => <StatCardSkeleton key={index} />)
        ) : (
          <>
            <StatCard
              label="Total paid"
              value={formatCurrency(summary.totalPaid)}
              icon="wallet"
              accent="success"
              hint="Across successful payments"
            />
            <StatCard
              label="Payment records"
              value={payments.length}
              icon="clipboard"
              accent="primary"
              hint="All transactions on your account"
            />
            <StatCard
              label="Pending payments"
              value={summary.pendingCount}
              icon="clock"
              accent="warning"
              hint="Waiting for confirmation"
            />
            <StatCard
              label="Refunded"
              value={summary.refundedCount}
              icon="refresh"
              accent="info"
              hint="Payments returned to you"
            />
          </>
        )}
      </div>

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
          </button>
        ))}
      </div>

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
      ) : filtered.length === 0 ? (
        <EmptyState
          icon="wallet"
          title={payments.length === 0 ? "No payments yet" : "No payments in this view"}
          description={
            payments.length === 0
              ? "Once you complete an online payment for a booking, your receipt will appear here."
              : "Try another payment status filter to see more records."
          }
          actionLabel={payments.length === 0 ? "View my bookings" : "Show all payments"}
          actionHref={payments.length === 0 ? "/dashboard/customer/bookings" : undefined}
          onAction={payments.length > 0 ? () => setFilter("all") : undefined}
        />
      ) : (
        <div className="overflow-hidden rounded-box border border-base-300 bg-base-100 shadow-sm">
          <div className="overflow-x-auto">
            <table className="table min-w-[760px]">
              <thead>
                <tr className="bg-base-200/60 text-xs uppercase tracking-wide text-base-content/55">
                  <th>Booking</th>
                  <th>Reference</th>
                  <th>Date</th>
                  <th className="text-right">Amount</th>
                  <th>Status</th>
                  <th className="text-right">Details</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((payment, index) => {
                  const paymentId = getEntityId(payment);
                  return (
                    <tr key={paymentId || index} className="hover:bg-base-200/40">
                      <td>
                        <p className="font-medium text-base-content">
                          {getPaymentPackageName(payment)}
                        </p>
                      </td>
                      <td>
                        <span className="font-mono text-xs text-base-content/60">
                          {getPaymentReference(payment) || "—"}
                        </span>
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
        title="Payment receipt"
      />
    </div>
  );
}
