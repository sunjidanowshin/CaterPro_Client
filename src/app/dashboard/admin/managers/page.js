import AdminManagers from "@/components/dashboard/AdminManagers";
import { requireRole } from "@/lib/auth-guard";

export const metadata = {
  title: "Managers",
};

export default async function AdminManagersPage() {
  await requireRole("admin");

  return <AdminManagers />;
}
