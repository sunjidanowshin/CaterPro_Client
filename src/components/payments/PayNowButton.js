"use client";

import { useState } from "react";
import { toast } from "sonner";
import Icon from "@/components/ui/Icon";
import { apiFetch } from "@/lib/api";

function getCheckoutUrl(response) {
  if (!response || typeof response !== "object") {
    return "";
  }

  return (
    response.url ||
    response.data?.url ||
    response.checkoutUrl ||
    response.data?.checkoutUrl ||
    ""
  );
}

export default function PayNowButton({
  bookingId,
  className = "btn-primary btn-sm",
  label = "Pay Now",
}) {
  const [loading, setLoading] = useState(false);

  async function handlePay() {
    if (!bookingId || loading) {
      return;
    }

    setLoading(true);

    try {
      const response = await apiFetch("/payments/checkout", {
        method: "POST",
        body: { bookingId },
      });
      const url = getCheckoutUrl(response);

      if (!url) {
        throw new Error("The checkout link was not returned. Please try again.");
      }

      toast.success("Redirecting you to secure checkout...");
      window.location.assign(url);
    } catch (error) {
      toast.error(error?.message || "Could not start checkout. Please try again.");
      setLoading(false);
    }
  }

  return (
    <button
      type="button"
      onClick={handlePay}
      disabled={loading}
      className={`btn font-medium ${className}`}
    >
      {loading ? (
        <span className="loading loading-spinner loading-xs" />
      ) : (
        <Icon name="wallet" className="h-4 w-4" />
      )}
      {loading ? "Redirecting..." : label}
    </button>
  );
}
