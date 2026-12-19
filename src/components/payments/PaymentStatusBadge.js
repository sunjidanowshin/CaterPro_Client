import StatusBadge from "@/components/ui/StatusBadge";
import { isAwaitingPayment } from "@/lib/payments";

export default function PaymentStatusBadge({ booking, status, className = "" }) {
  const awaiting =
    status === undefined && isAwaitingPayment(booking);

  if (awaiting) {
    return (
      <span
        className={`badge badge-warning border-none font-medium ${className}`}
      >
        Awaiting Payment
      </span>
    );
  }

  return (
    <StatusBadge
      status={status || booking?.paymentStatus || "pending"}
      className={className}
    />
  );
}
