import { getEntityId } from "@/lib/format";

export const PAID_PAYMENT_STATUSES = ["paid", "succeeded", "success", "complete", "completed"];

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

  return "";
}

export function getPaymentPackageName(payment) {
  if (!payment) {
    return "Catering booking";
  }

  return (
    payment.packageName ||
    payment.booking?.packageName ||
    payment.booking?.package?.name ||
    payment.package?.name ||
    payment.bookingId?.packageName ||
    payment.description ||
    "Catering booking"
  );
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
