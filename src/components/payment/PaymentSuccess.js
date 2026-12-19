"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { toast } from "sonner";
import Icon from "@/components/ui/Icon";
import { apiFetch } from "@/lib/api";

function extractBookingId(payload) {
  const candidates = [
    payload?.bookingId,
    payload?.booking,
    payload?.payment?.bookingId,
    payload?.payment?.booking,
    payload?.transaction?.bookingId,
  ];

  for (const candidate of candidates) {
    if (typeof candidate === "string" && candidate) {
      return candidate;
    }

    if (candidate && typeof candidate === "object") {
      const id = candidate._id || candidate.id;
      if (id) {
        return String(id);
      }
    }
  }

  return "";
}

async function refreshBooking(bookingId) {
  if (!bookingId) {
    return;
  }

  try {
    await apiFetch(`/bookings/${bookingId}`, { cache: "no-store" });
  } catch (error) {
    console.warn(
      "[PaymentSuccess] Could not refresh booking after payment:",
      error?.message || error,
    );
  }
}

function isFailurePayload(payload) {
  if (!payload || typeof payload !== "object") {
    return false;
  }

  if (payload.verified === false || payload.success === false || payload.paid === false) {
    return true;
  }

  const status = String(payload.status || payload.paymentStatus || "").toLowerCase();
  return ["failed", "unpaid", "canceled", "cancelled", "expired"].includes(status);
}

export default function PaymentSuccess() {
  const searchParams = useSearchParams();
  const sessionId =
    searchParams.get("session_id") || searchParams.get("sessionId") || "";
  const [state, setState] = useState({
    status: sessionId ? "loading" : "missing",
    message: "",
    bookingId: "",
  });
  const startedRef = useRef(false);

  useEffect(() => {
    if (!sessionId || startedRef.current) {
      return undefined;
    }

    startedRef.current = true;
    let cancelled = false;
    const storageKey = `caterpro:payment-verify:${sessionId}`;

    async function verify() {
      try {
        const cached = sessionStorage.getItem(storageKey);
        if (cached) {
          const parsed = JSON.parse(cached);
          if (parsed?.status === "success") {
            await refreshBooking(parsed.bookingId);
            if (!cancelled) {
              setState(parsed);
            }
            return;
          }
        }
      } catch {
        // Ignore storage access issues and verify with the server.
      }

      try {
        const response = await apiFetch("/payments/verify", {
          method: "POST",
          body: { sessionId },
        });
        const payload =
          response?.data && typeof response.data === "object" ? response.data : response;

        if (isFailurePayload(payload)) {
          const message =
            payload?.message || "Your payment could not be verified. Please contact support.";
          if (!cancelled) {
            setState({ status: "error", message, bookingId: "" });
          }
          toast.error(message);
          return;
        }

        const nextState = {
          status: "success",
          message:
            payload?.message ||
            "Your payment has been verified and your booking is now paid.",
          bookingId: extractBookingId(payload),
        };

        await refreshBooking(nextState.bookingId);

        try {
          sessionStorage.setItem(storageKey, JSON.stringify(nextState));
        } catch {
          // Ignore storage access issues.
        }

        if (!cancelled) {
          setState(nextState);
          toast.success("Payment confirmed.");
        }
      } catch (error) {
        const message =
          error?.message || "We could not verify your payment. Please try again later.";
        if (!cancelled) {
          setState({ status: "error", message, bookingId: "" });
          toast.error(message);
        }
      }
    }

    verify();
    return () => {
      cancelled = true;
    };
  }, [sessionId]);

  const bookingHref = state.bookingId
    ? `/dashboard/customer/bookings/${state.bookingId}`
    : "/dashboard/customer/bookings";

  if (state.status === "loading") {
    return (
      <div className="mx-auto flex w-full max-w-lg flex-1 items-center px-4 py-16 sm:px-6">
        <div className="w-full rounded-box border border-base-300 bg-base-100 p-8 text-center shadow-sm">
          <span className="loading loading-spinner loading-lg text-primary" />
          <h1 className="mt-5 font-serif text-2xl font-semibold text-base-content">
            Verifying your payment
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-base-content/60">
            Please wait while we confirm your payment with our secure payment provider. Do not
            close this page.
          </p>
        </div>
      </div>
    );
  }

  if (state.status === "success") {
    return (
      <div className="mx-auto flex w-full max-w-lg flex-1 items-center px-4 py-16 sm:px-6">
        <div className="w-full rounded-box border border-success/30 bg-base-100 p-8 text-center shadow-sm">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-success/15 text-success">
            <Icon name="check" className="h-8 w-8" />
          </div>
          <p className="mt-5 text-xs font-semibold uppercase tracking-[0.18em] text-accent">
            Payment confirmed
          </p>
          <h1 className="mt-2 font-serif text-3xl font-semibold text-base-content">
            Thank you for your payment
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-base-content/65">{state.message}</p>
          <div className="mt-7 flex flex-col gap-2 sm:flex-row sm:justify-center">
            <Link href={bookingHref} className="btn btn-primary font-medium">
              <Icon name="calendar" className="h-4 w-4" />
              View booking details
            </Link>
            <Link
              href="/dashboard/customer/payments"
              className="btn btn-outline btn-primary font-medium"
            >
              <Icon name="wallet" className="h-4 w-4" />
              Payment history
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const missing = state.status === "missing";

  return (
    <div className="mx-auto flex w-full max-w-lg flex-1 items-center px-4 py-16 sm:px-6">
      <div className="w-full rounded-box border border-base-300 bg-base-100 p-8 text-center shadow-sm">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-error/10 text-error">
          <Icon name="alert" className="h-8 w-8" />
        </div>
        <p className="mt-5 text-xs font-semibold uppercase tracking-[0.18em] text-accent">
          Payment status
        </p>
        <h1 className="mt-2 font-serif text-3xl font-semibold text-base-content">
          {missing ? "Payment session not found" : "We could not verify your payment"}
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-base-content/65">
          {missing
            ? "This page needs a payment session reference. If you completed a payment, check your payment history or booking details."
            : state.message}
        </p>
        <div className="mt-7 flex flex-col gap-2 sm:flex-row sm:justify-center">
          <Link href="/dashboard/customer/bookings" className="btn btn-primary font-medium">
            <Icon name="calendar" className="h-4 w-4" />
            Go to my bookings
          </Link>
          <Link
            href="/dashboard/customer/payments"
            className="btn btn-outline btn-primary font-medium"
          >
            <Icon name="wallet" className="h-4 w-4" />
            Payment history
          </Link>
        </div>
        <p className="mt-5 text-xs text-base-content/50">
          If money was deducted and your booking still shows unpaid, please contact CaterPro
          support with your payment receipt.
        </p>
      </div>
    </div>
  );
}
