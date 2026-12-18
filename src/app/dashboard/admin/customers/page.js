import AdminCustomers from "@/components/dashboard/AdminCustomers";
import { requireRole } from "@/lib/auth-guard";

export const metadata = {
  title: "Customers",
};

export default async function AdminCustomersPage() {
  await requireRole("admin");

  return <AdminCustomers />;
}
