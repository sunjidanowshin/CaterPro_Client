import DashboardShell from "@/components/dashboard/DashboardShell";
import { requireUser } from "@/lib/auth-guard";

export const dynamic = "force-dynamic";

export default async function DashboardLayout({ children }) {
  const session = await requireUser();

  return <DashboardShell user={session.user}>{children}</DashboardShell>;
}
