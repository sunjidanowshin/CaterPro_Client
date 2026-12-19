import ManagerPayments from "@/components/dashboard/ManagerPayments";
import { requireRole } from "@/lib/auth-guard";

export const metadata = {
  title: "Payments",
};

export default async function ManagerPaymentsPage() {
  await requireRole("manager");

  return <ManagerPayments />;
}
