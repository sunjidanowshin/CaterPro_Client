import { Suspense } from "react";
import DashboardShell from "@/components/dashboard/DashboardShell";
import DashboardLoading from "./loading";
import { requireUser } from "@/lib/auth-guard";

export const dynamic = "force-dynamic";

async function AuthenticatedDashboard({ children }) {
  const session = await requireUser();

  return <DashboardShell user={session.user}>{children}</DashboardShell>;
}

export default function DashboardLayout({ children }) {
  return (
    <Suspense fallback={<DashboardLoading />}>
      <AuthenticatedDashboard>{children}</AuthenticatedDashboard>
    </Suspense>
  );
}
