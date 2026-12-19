import { apiFetch } from "@/lib/api";
import { getEntityId } from "@/lib/format";

export const PAID_PAYMENT_STATUSES = ["paid", "succeeded", "success", "complete", "completed"];
const packageNameCache = new Map();

function readPaymentPackageName(payment) {
  if (!payment || typeof payment !== "object") {
    return "";
  }

  const candidates = [
    payment.packageName,
    payment.packageTitle,
    payment.package?.name,
    payment.package?.title,
    payment.booking?.packageName,
    payment.booking?.packageTitle,
    payment.booking?.package?.name,
    payment.booking?.package?.title,
    payment.bookingId?.packageName,
    payment.bookingId?.package?.name,
    payment.metadata?.packageName,
    payment.metadata?.package_name,
  ];

  for (const candidate of candidates) {
    if (typeof candidate === "string" && candidate.trim()) {
      return candidate.trim();
    }
  }

  return "";
}

function hasExplicitPackageName(payment) {
  return Boolean(readPaymentPackageName(payment));
}

export function isAwaitingPayment(booking) {
  return Boolean(booking) && booking.status === "completed" && booking.paymentStatus !== "paid";
}

export function isPaidPayment(payment) {
  const status = String(getPaymentStatus(payment)).toLowerCase();
  return PAID_PAYMENT_STATUSES.includes(status);
}

export function getPaymentStatus(payment) {
  return payment?.paymentStatus || payment?.status || "pending";
}

export function getPaymentAmount(payment) {
  const value =
    payment?.amount ??
    payment?.amountPaid ??
    payment?.totalAmount ??
    payment?.booking?.totalAmount ??
    payment?.booking?.totalAmountDue ??
    0;
  const numeric = Number(value);
  return Number.isFinite(numeric) ? numeric : 0;
}

export function getPaymentDate(payment) {
  return (
    payment?.paidAt ||
    payment?.createdAt ||
    payment?.updatedAt ||
    payment?.booking?.paidAt ||
    payment?.booking?.createdAt ||
    null
  );
}

export function getPaymentBookingId(payment) {
  if (!payment) {
    return "";
  }

  if (typeof payment.bookingId === "string") {
    return payment.bookingId;
  }

  if (payment.bookingId && typeof payment.bookingId === "object") {
    return getEntityId(payment.bookingId);
  }

  if (payment.booking && typeof payment.booking === "object") {
    return getEntityId(payment.booking);
  }

  if (typeof payment.booking === "string") {
    return payment.booking;
  }

  return "";
}

export function getPaymentPackageName(payment) {
  if (!payment) {
    return "Catering booking";
  }

  const explicitName = readPaymentPackageName(payment);
  if (explicitName) {
    return explicitName;
  }

  const bookingId = getPaymentBookingId(payment);
  if (bookingId && packageNameCache.get(bookingId)) {
    return packageNameCache.get(bookingId);
  }

  return payment.description || "Catering booking";
}

export async function enrichPaymentPackageNames(payments, { signal } = {}) {
  const items = Array.isArray(payments) ? payments : [];
  const pendingBookingIds = new Set();

  for (const payment of items) {
    if (hasExplicitPackageName(payment)) {
      continue;
    }

    const bookingId = getPaymentBookingId(payment);
    if (bookingId && !packageNameCache.has(bookingId)) {
      pendingBookingIds.add(bookingId);
    }
  }

  if (pendingBookingIds.size > 0) {
    await Promise.all(
      [...pendingBookingIds].slice(0, 30).map(async (bookingId) => {
        try {
          const response = await apiFetch(`/bookings/${bookingId}`, { signal });
          const booking =
            response?.booking ||
            response?.data?.booking ||
            response?.data ||
            response;
          const name =
            typeof booking?.packageName === "string" ? booking.packageName.trim() : "";

          if (name) {
            packageNameCache.set(bookingId, name);
          }
        } catch (error) {
          if (error?.name === "AbortError") {
            return;
          }
        }
      }),
    );
  }

  return items.map((payment) => {
    if (hasExplicitPackageName(payment)) {
      return payment;
    }

    const bookingId = getPaymentBookingId(payment);
    const cachedName = bookingId ? packageNameCache.get(bookingId) : "";

    if (cachedName) {
      return { ...payment, packageName: cachedName };
    }

    return payment;
  });
}

export function getPaymentCustomerName(payment) {
  if (!payment) {
    return "Customer";
  }

  return (
    payment.customerName ||
    payment.customer?.name ||
    payment.user?.name ||
    payment.booking?.customerName ||
    payment.booking?.customer?.name ||
    "Customer"
  );
}

export function getPaymentManagerName(payment) {
  if (!payment) {
    return "CaterPro partner";
  }

  return (
    payment.businessName ||
    payment.managerName ||
    payment.manager?.businessName ||
    payment.manager?.name ||
    payment.booking?.businessName ||
    payment.booking?.managerName ||
    payment.booking?.manager?.businessName ||
    "CaterPro partner"
  );
}

export function getPaymentMethod(payment) {
  const method =
    payment?.paymentMethod ||
    payment?.method ||
    payment?.paymentIntent?.payment_method ||
    payment?.card?.brand ||
    "";
  return typeof method === "string" ? method.replace(/_/g, " ") : "";
}

export function getPaymentReference(payment) {
  return (
    payment?.reference ||
    payment?.transactionId ||
    payment?.paymentIntentId ||
    payment?.stripeSessionId ||
    payment?.sessionId ||
    getEntityId(payment) ||
    ""
  );
}

export function getNotificationIsRead(notification) {
  return Boolean(notification?.read || notification?.isRead || notification?.readAt);
}

export function getNotificationTitle(notification) {
  return notification?.title || notification?.subject || "Notification";
}

export function getNotificationMessage(notification) {
  return notification?.message || notification?.body || notification?.description || "";
}
