import AdminReports from "@/components/dashboard/AdminReports";
import { requireRole } from "@/lib/auth-guard";

export const metadata = {
  title: "Reports",
};

export default async function AdminReportsPage() {
  await requireRole("admin");

  return <AdminReports />;
}
