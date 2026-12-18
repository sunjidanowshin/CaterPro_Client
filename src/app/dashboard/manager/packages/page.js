import ManagerPackages from "@/components/dashboard/ManagerPackages";
import { requireRole } from "@/lib/auth-guard";

export const metadata = {
  title: "My Packages",
};

export default async function ManagerPackagesPage() {
  await requireRole("manager");

  return <ManagerPackages />;
}
