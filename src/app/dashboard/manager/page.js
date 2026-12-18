import ManagerOverview from "@/components/dashboard/ManagerOverview";
import { requireRole } from "@/lib/auth-guard";

export const metadata = {
  title: "Manager Dashboard",
};

export default async function ManagerDashboardPage() {
  const session = await requireRole("manager");

  return <ManagerOverview user={session.user} />;
}
