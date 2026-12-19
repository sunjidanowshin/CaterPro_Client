import Link from "next/link";
import Icon from "@/components/ui/Icon";

export const metadata = {
  title: "Payment Cancelled",
};

export default function PaymentCancelPage() {
  return (
    <div className="mx-auto flex w-full max-w-lg flex-1 items-center px-4 py-16 sm:px-6">
      <div className="w-full rounded-box border border-base-300 bg-base-100 p-8 text-center shadow-sm">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-secondary/20 text-primary">
          <Icon name="wallet" className="h-8 w-8" />
        </div>
        <p className="mt-5 text-xs font-semibold uppercase tracking-[0.18em] text-accent">
          Checkout cancelled
        </p>
        <h1 className="mt-2 font-serif text-3xl font-semibold text-base-content">
          No payment was taken
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-base-content/65">
          Your checkout was cancelled before the payment completed. Your booking is still safe, and
          you can return to it whenever you are ready to pay.
        </p>
        <div className="mt-7 flex flex-col gap-2 sm:flex-row sm:justify-center">
          <Link href="/dashboard/customer/bookings" className="btn btn-primary font-medium">
            <Icon name="calendar" className="h-4 w-4" />
            Back to my bookings
          </Link>
          <Link href="/packages" className="btn btn-outline btn-primary font-medium">
            <Icon name="package" className="h-4 w-4" />
            Browse packages
          </Link>
        </div>
        <p className="mt-5 text-xs text-base-content/50">
          If you need help completing a payment, please contact CaterPro support.
        </p>
      </div>
    </div>
  );
}
