"use client";

import { useEffect, useState } from "react";
import Icon from "@/components/ui/Icon";
import Modal from "@/components/ui/Modal";
import StatusBadge from "@/components/ui/StatusBadge";
import { Skeleton } from "@/components/ui/Skeleton";
import { apiFetch } from "@/lib/api";
import { formatCurrency, formatDateTime, getEntity, getEntityId } from "@/lib/format";
import {
  enrichPaymentPackageNames,
  getPaymentAmount,
  getPaymentBookingId,
  getPaymentCustomerName,
  getPaymentManagerName,
  getPaymentMethod,
  getPaymentPackageName,
  getPaymentReference,
  getPaymentStatus,
} from "@/lib/payments";

function extractPayment(response) {
  const payment = getEntity(response, "payment");
  if (
    payment &&
    typeof payment === "object" &&
    !Array.isArray(payment) &&
    (payment._id || payment.id || payment.status || payment.amount !== undefined)
  ) {
    return payment;
  }

  if (response?.data && typeof response.data === "object") {
    return response.data;
  }

  return response || null;
}

function DetailRow({ label, children }) {
  if (children === undefined || children === null || children === "") {
    return null;
  }

  return (
    <div className="flex flex-wrap items-start justify-between gap-2 border-b border-base-300/70 pb-2.5 last:border-b-0 last:pb-0">
      <dt className="text-xs font-medium uppercase tracking-wide text-base-content/50">
        {label}
      </dt>
      <dd className="min-w-0 break-words text-right text-sm font-medium text-base-content">
        {children}
      </dd>
    </div>
  );
}

export default function PaymentDetailModal({ open, paymentId, onClose, title = "Payment details" }) {
  const [payment, setPayment] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [reloadToken, setReloadToken] = useState(0);

  useEffect(() => {
    if (!open || !paymentId) {
      return undefined;
    }

    const controller = new AbortController();

    async function loadPayment() {
      setLoading(true);
      setError("");

      try {
        const response = await apiFetch(`/payments/${paymentId}`, {
          signal: controller.signal,
        });

        if (controller.signal.aborted) {
          return;
        }

        const loadedPayment = extractPayment(response);
        const [paymentWithName] = await enrichPaymentPackageNames(
          loadedPayment ? [loadedPayment] : [],
          { signal: controller.signal },
        );

        if (controller.signal.aborted) {
          return;
        }

        setPayment(paymentWithName || loadedPayment);
      } catch (fetchError) {
        if (fetchError?.name === "AbortError" || controller.signal.aborted) {
          return;
        }

        setError(fetchError.message || "Could not load payment details.");
        setPayment(null);
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    loadPayment();
    return () => controller.abort();
  }, [open, paymentId, reloadToken]);

  const status = payment ? getPaymentStatus(payment) : "";
  const reference = payment ? getPaymentReference(payment) : "";
  const bookingId = payment ? getPaymentBookingId(payment) : "";
  const refundedAt = payment?.refundedAt || payment?.refund?.createdAt || payment?.refunded_at;

  return (
    <Modal open={open} title={title} onClose={onClose} size="md">
      {loading ? (
        <div className="space-y-4">
          <div className="flex items-center justify-between gap-4">
            <Skeleton className="h-7 w-32" />
            <Skeleton className="h-6 w-24 rounded-full" />
          </div>
          <Skeleton className="h-12 w-48" />
          <div className="space-y-3 pt-2">
            {Array.from({ length: 6 }).map((_, index) => (
              <div key={index} className="flex items-center justify-between gap-4">
                <Skeleton className="h-4 w-24" />
                <Skeleton className="h-4 w-32" />
              </div>
            ))}
          </div>
        </div>
      ) : error ? (
        <div className="rounded-box border border-dashed border-base-300 bg-base-200/40 p-5 text-center">
          <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-error/10 text-error">
            <Icon name="alert" className="h-5 w-5" />
          </div>
          <p className="mt-3 text-sm font-medium text-base-content">
            Payment details unavailable
          </p>
          <p className="mt-1 text-sm text-base-content/60">{error}</p>
          <button
            type="button"
            onClick={() => setReloadToken((value) => value + 1)}
            className="btn btn-primary btn-sm mt-4 font-medium"
          >
            Try again
          </button>
        </div>
      ) : !payment ? (
        <p className="rounded-box border border-dashed border-base-300 p-5 text-center text-sm text-base-content/60">
          No payment information was found for this record.
        </p>
      ) : (
        <div className="space-y-5">
          <div className="rounded-box bg-base-200/60 p-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-base-content/50">
                  Amount
                </p>
                <p className="mt-1 text-2xl font-semibold text-primary">
                  {formatCurrency(getPaymentAmount(payment))}
                </p>
              </div>
              <StatusBadge status={status} />
            </div>
            <p className="mt-3 text-sm font-medium text-base-content">
              {getPaymentPackageName(payment)}
            </p>
          </div>

          <dl className="space-y-2.5">
            <DetailRow label="Customer">{getPaymentCustomerName(payment)}</DetailRow>
            <DetailRow label="Catering partner">{getPaymentManagerName(payment)}</DetailRow>
            <DetailRow label="Booking reference">
              {bookingId || payment.bookingNumber || payment.bookingRef || ""}
            </DetailRow>
            <DetailRow label="Payment status">
              <StatusBadge status={status} />
            </DetailRow>
            <DetailRow label="Payment method">{getPaymentMethod(payment)}</DetailRow>
            <DetailRow label="Reference">
              <span className="font-mono text-xs">{reference}</span>
            </DetailRow>
            <DetailRow label="Record ID">
              <span className="font-mono text-xs">{getEntityId(payment)}</span>
            </DetailRow>
            <DetailRow label="Created">
              {payment.createdAt ? formatDateTime(payment.createdAt) : ""}
            </DetailRow>
            <DetailRow label="Paid">
              {payment.paidAt ? formatDateTime(payment.paidAt) : ""}
            </DetailRow>
            <DetailRow label="Refunded">
              {refundedAt ? formatDateTime(refundedAt) : ""}
            </DetailRow>
            <DetailRow label="Failure reason">{payment.failureReason || payment.failureMessage}</DetailRow>
          </dl>
        </div>
      )}
    </Modal>
  );
}
