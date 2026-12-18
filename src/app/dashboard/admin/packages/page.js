import AdminPackages from "@/components/dashboard/AdminPackages";
import { requireRole } from "@/lib/auth-guard";

export const metadata = {
  title: "Packages",
};

export default async function AdminPackagesPage() {
  await requireRole("admin");

  return <AdminPackages />;
}
