import CustomerPayments from "@/components/dashboard/CustomerPayments";
import { requireRole } from "@/lib/auth-guard";

export const metadata = {
  title: "Payment History",
};

export default async function CustomerPaymentsPage() {
  await requireRole("customer");

  return <CustomerPayments />;
}
