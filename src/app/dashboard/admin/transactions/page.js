import AdminTransactions from "@/components/dashboard/AdminTransactions";
import { requireRole } from "@/lib/auth-guard";

export const metadata = {
  title: "Transactions",
};

export default async function AdminTransactionsPage() {
  await requireRole("admin");

  return <AdminTransactions />;
}
