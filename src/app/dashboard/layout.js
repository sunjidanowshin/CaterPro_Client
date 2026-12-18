import DashboardShell from "@/components/dashboard/DashboardShell";
import { requireUser } from "@/lib/auth-guard";

export default async function DashboardLayout({ children }) {
  const session = await requireUser();

  return <DashboardShell user={session.user}>{children}</DashboardShell>;
}
