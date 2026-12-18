import CustomerPackages from "@/components/dashboard/CustomerPackages";
import { requireRole } from "@/lib/auth-guard";

export const metadata = {
  title: "Explore Packages",
};

export default async function CustomerPackagesPage() {
  await requireRole("customer");

  return <CustomerPackages />;
}
