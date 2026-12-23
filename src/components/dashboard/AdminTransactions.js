"use client";

import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import PaymentDetailModal from "@/components/payments/PaymentDetailModal";
import ConfirmDialog from "@/components/ui/ConfirmDialog";
import EmptyState from "@/components/ui/EmptyState";
import Icon from "@/components/ui/Icon";
import PageHeader from "@/components/ui/PageHeader";
import StatCard from "@/components/ui/StatCard";
import StatusBadge from "@/components/ui/StatusBadge";
import { StatCardSkeleton, TableSkeleton } from "@/components/ui/Skeleton";
import { apiFetch, buildQuery } from "@/lib/api";
import { formatCurrency, formatDate, getEntityId, getItems } from "@/lib/format";
import { getAwaitingPaymentList, getStats } from "@/lib/stats";
import {
  enrichPaymentPackageNames,
  getPaymentAmount,
  getPaymentCustomerName,
  getPaymentDate,
  getPaymentManagerName,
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

function canRefund(transaction) {
  const status = String(getPaymentStatus(transaction)).toLowerCase();
  if (status.includes("refund")) {
    return false;
  }
  return isPaidPayment(transaction);
}

function getAwaitingBookingDetails(item) {
  const booking = item?.booking && typeof item.booking === "object" ? item.booking : item;

  return {
    packageName:
      item?.packageName ||
      booking?.packageName ||
      booking?.package?.name ||
      "Catering package",
    customerName:
      item?.customerName ||
      booking?.customerName ||
      booking?.customer?.name ||
      "Customer",
    managerName:
      booking?.businessName ||
      booking?.managerName ||
      item?.businessName ||
      item?.managerName ||
      "",
    amount: Number(item?.totalAmount ?? item?.amount ?? booking?.totalAmount ?? 0),
    date: booking?.eventDate || booking?.completedAt || booking?.createdAt || item?.createdAt,
  };
}

export default function AdminTransactions() {
  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [filter, setFilter] = useState("all");
  const [selectedId, setSelectedId] = useState("");
  const [refundTarget, setRefundTarget] = useState(null);
  const [refunding, setRefunding] = useState(false);
  const [reloadToken, setReloadToken] = useState(0);
  const [awaitingPayment, setAwaitingPayment] = useState([]);
  const [awaitingLoading, setAwaitingLoading] = useState(true);

  useEffect(() => {
    const controller = new AbortController();

    async function loadAwaitingPayment() {
      try {
        const response = await apiFetch("/stats/admin", {
          signal: controller.signal,
        });

        if (!controller.signal.aborted) {
          setAwaitingPayment(getAwaitingPaymentList(getStats(response)));
        }
      } catch {
        if (!controller.signal.aborted) {
          setAwaitingPayment([]);
        }
      } finally {
        if (!controller.signal.aborted) {
          setAwaitingLoading(false);
        }
      }
    }

    loadAwaitingPayment();
    return () => controller.abort();
  }, [reloadToken]);

  useEffect(() => {
    const controller = new AbortController();

    async function loadTransactions() {
      setLoading(true);
      setError("");

      try {
        const query = buildQuery({ status: filter === "all" ? undefined : filter });
        const response = await apiFetch(`/admin/transactions${query}`, {
          signal: controller.signal,
        });

        if (controller.signal.aborted) {
          return;
        }

        const transactionsWithNames = await enrichPaymentPackageNames(
          getItems(response),
          { signal: controller.signal },
        );

        if (controller.signal.aborted) {
          return;
        }

        setTransactions(transactionsWithNames);
      } catch (fetchError) {
        if (fetchError?.name === "AbortError" || controller.signal.aborted) {
          return;
        }

        const message = fetchError.message || "Could not load transactions.";
        setError(message);
        setTransactions([]);
        toast.error(message);
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    loadTransactions();
    return () => controller.abort();
  }, [filter, reloadToken]);

  const summary = useMemo(() => {
    let collected = 0;
    let paidCount = 0;
    let pendingCount = 0;
    let refundedCount = 0;

    for (const transaction of transactions) {
      const status = String(getPaymentStatus(transaction)).toLowerCase();

      if (isPaidPayment(transaction)) {
        collected += getPaymentAmount(transaction);
        paidCount += 1;
      }

      if (status.includes("refund")) {
        refundedCount += 1;
      } else if (status.includes("pending") || status === "processing" || status === "unpaid") {
        pendingCount += 1;
      }
    }

    return { collected, paidCount, pendingCount, refundedCount };
  }, [transactions]);

  async function handleRefund() {
    if (!refundTarget || refunding) {
      return;
    }

    const transactionId = getEntityId(refundTarget);
    if (!transactionId) {
      toast.error("This transaction is missing an identifier.");
      return;
    }

    setRefunding(true);

    try {
      await apiFetch(`/admin/transactions/${transactionId}/refund`, {
        method: "PATCH",
      });
      toast.success("Refund processed successfully.");
      setTransactions((current) =>
        current.map((transaction) =>
          getEntityId(transaction) === transactionId
            ? {
                ...transaction,
                status: "refunded",
                paymentStatus: "refunded",
                refundedAt: new Date().toISOString(),
              }
            : transaction,
        ),
      );
      setRefundTarget(null);
    } catch (refundError) {
      toast.error(refundError.message || "Could not process this refund.");
    } finally {
      setRefunding(false);
    }
  }

  return (
    <div className="space-y-7">
      <PageHeader
        eyebrow="Admin dashboard"
        title="Transactions"
        description="Review every payment transaction on CaterPro, inspect payment details, and issue refunds when needed."
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {loading ? (
          Array.from({ length: 4 }).map((_, index) => <StatCardSkeleton key={index} />)
        ) : (
          <>
            <StatCard
              label="Collected in view"
              value={formatCurrency(summary.collected)}
              icon="wallet"
              accent="success"
              hint="Paid transactions shown"
            />
            <StatCard
              label="Transactions in view"
              value={transactions.length}
              icon="clipboard"
              accent="primary"
              hint="Matching current filter"
            />
            <StatCard
              label="Pending"
              value={summary.pendingCount}
              icon="clock"
              accent="warning"
              hint="Not yet paid"
            />
            <StatCard
              label="Refunded"
              value={summary.refundedCount}
              icon="refresh"
              accent="info"
              hint="Returned to customers"
            />
          </>
        )}
      </div>

      <section className="rounded-box border border-base-300 bg-base-100 p-5 shadow-sm sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-serif text-xl font-semibold text-base-content">
              Completed bookings awaiting payment
            </h2>
            <p className="mt-1 text-sm text-base-content/60">
              Completed events where the customer has not completed payment yet.
            </p>
          </div>
          <span className="badge badge-warning border-none font-medium">
            {awaitingLoading ? "Loading..." : `${awaitingPayment.length} awaiting`}
          </span>
        </div>

        {awaitingLoading ? (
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
              const details = getAwaitingBookingDetails(item);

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

      <div className="flex flex-wrap items-center gap-2">
        {FILTERS.map((item) => (
          <button
            key={item.value}
            type="button"
            onClick={() => setFilter(item.value)}
            disabled={loading && filter === item.value}
            className={`btn btn-sm font-medium ${
              filter === item.value ? "btn-primary" : "btn-outline border-base-300"
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {loading ? (
        <TableSkeleton rows={5} columns={6} />
      ) : error ? (
        <EmptyState
          icon="alert"
          title="Could not load transactions"
          description={error}
          actionLabel="Try again"
          onAction={() => {
            setLoading(true);
            setError("");
            setReloadToken((value) => value + 1);
          }}
        />
      ) : transactions.length === 0 ? (
        <EmptyState
          icon="wallet"
          title="No transactions found"
          description={
            filter === "all"
              ? "Payment transactions will appear here once customers start paying for bookings."
              : "No transactions match this status filter. Try another filter."
          }
          actionLabel={filter === "all" ? undefined : "Show all transactions"}
          onAction={filter === "all" ? undefined : () => setFilter("all")}
        />
      ) : (
        <div className="overflow-hidden rounded-box border border-base-300 bg-base-100 shadow-sm">
          <div className="overflow-x-auto">
            <table className="table min-w-[860px]">
              <thead>
                <tr className="bg-base-200/60 text-xs uppercase tracking-wide text-base-content/55">
                  <th>Booking</th>
                  <th>Customer</th>
                  <th>Manager</th>
                  <th>Date</th>
                  <th className="text-right">Amount</th>
                  <th>Status</th>
                  <th className="text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {transactions.map((transaction, index) => {
                  const transactionId = getEntityId(transaction);
                  const status = getPaymentStatus(transaction);
                  return (
                    <tr key={transactionId || index} className="hover:bg-base-200/40">
                      <td>
                        <p className="font-medium text-base-content">
                          {getPaymentPackageName(transaction)}
                        </p>
                        <p className="mt-0.5 font-mono text-[0.7rem] text-base-content/50">
                          {getPaymentReference(transaction) || "—"}
                        </p>
                      </td>
                      <td className="text-sm text-base-content/75">
                        {getPaymentCustomerName(transaction)}
                      </td>
                      <td className="text-sm text-base-content/70">
                        {getPaymentManagerName(transaction)}
                      </td>
                      <td className="whitespace-nowrap text-sm text-base-content/70">
                        {formatDate(getPaymentDate(transaction))}
                      </td>
                      <td className="whitespace-nowrap text-right font-semibold text-primary">
                        {formatCurrency(getPaymentAmount(transaction))}
                      </td>
                      <td>
                        <StatusBadge status={status} />
                      </td>
                      <td>
                        <div className="flex justify-end gap-1">
                          <button
                            type="button"
                            onClick={() => setSelectedId(transactionId)}
                            disabled={!transactionId}
                            className="btn btn-ghost btn-xs font-medium text-primary"
                            aria-label="View transaction details"
                          >
                            <Icon name="eye" className="h-3.5 w-3.5" />
                            View
                          </button>
                          {canRefund(transaction) ? (
                            <button
                              type="button"
                              onClick={() => setRefundTarget(transaction)}
                              className="btn btn-ghost btn-xs font-medium text-error"
                            >
                              <Icon name="refresh" className="h-3.5 w-3.5" />
                              Refund
                            </button>
                          ) : null}
                        </div>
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
        title="Transaction details"
      />

      <ConfirmDialog
        open={Boolean(refundTarget)}
        title="Refund this payment?"
        message={
          refundTarget
            ? `This will refund ${formatCurrency(
                getPaymentAmount(refundTarget),
              )} for ${getPaymentPackageName(refundTarget)} to the customer. This action cannot be undone.`
            : ""
        }
        confirmLabel="Refund payment"
        cancelLabel="Keep payment"
        tone="error"
        loading={refunding}
        onConfirm={handleRefund}
        onCancel={() => {
          if (!refunding) {
            setRefundTarget(null);
          }
        }}
      />
    </div>
  );
}
