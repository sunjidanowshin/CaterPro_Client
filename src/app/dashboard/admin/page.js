import DashboardPlaceholder from "@/components/DashboardPlaceholder";
import { requireRole } from "@/lib/auth-guard";

export const metadata = {
  title: "Admin Dashboard | CaterPro",
};

export default async function AdminDashboardPage() {
  const session = await requireRole("admin");

  return <DashboardPlaceholder role="admin" user={session.user} />;
}
