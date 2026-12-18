import AdminOverview from "@/components/dashboard/AdminOverview";
import { requireRole } from "@/lib/auth-guard";

export const metadata = {
  title: "Admin Dashboard",
};

export default async function AdminDashboardPage() {
  const session = await requireRole("admin");

  return <AdminOverview user={session.user} />;
}
