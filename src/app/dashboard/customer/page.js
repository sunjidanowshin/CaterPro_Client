import CustomerOverview from "@/components/dashboard/CustomerOverview";
import { requireRole } from "@/lib/auth-guard";

export const metadata = {
  title: "Customer Dashboard",
};

export default async function CustomerDashboardPage() {
  const session = await requireRole("customer");

  return <CustomerOverview user={session.user} />;
}
