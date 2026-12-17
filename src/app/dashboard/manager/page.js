import DashboardPlaceholder from "@/components/DashboardPlaceholder";
import { requireRole } from "@/lib/auth-guard";

export const metadata = {
  title: "Manager Dashboard | CaterPro",
};

export default async function ManagerDashboardPage() {
  const session = await requireRole("manager");

  return <DashboardPlaceholder role="manager" user={session.user} />;
}
