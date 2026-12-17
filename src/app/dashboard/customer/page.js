import DashboardPlaceholder from "@/components/DashboardPlaceholder";
import { requireRole } from "@/lib/auth-guard";

export const metadata = {
  title: "Customer Dashboard | CaterPro",
};

export default async function CustomerDashboardPage() {
  const session = await requireRole("customer");

  return <DashboardPlaceholder role="customer" user={session.user} />;
}
