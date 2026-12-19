import { Suspense } from "react";
import PaymentSuccess from "@/components/payment/PaymentSuccess";

export const metadata = {
  title: "Payment Successful",
};

function PaymentSuccessFallback() {
  return (
    <div className="mx-auto flex w-full max-w-lg flex-1 items-center px-4 py-16 sm:px-6">
      <div className="w-full rounded-box border border-base-300 bg-base-100 p-8 text-center shadow-sm">
        <span className="loading loading-spinner loading-lg text-primary" />
        <h1 className="mt-5 font-serif text-2xl font-semibold text-base-content">
          Verifying your payment
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-base-content/60">
          Please wait while we confirm your payment.
        </p>
      </div>
    </div>
  );
}

export default function PaymentSuccessPage() {
  return (
    <Suspense fallback={<PaymentSuccessFallback />}>
      <PaymentSuccess />
    </Suspense>
  );
}
