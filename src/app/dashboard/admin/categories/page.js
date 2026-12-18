import AdminCategories from "@/components/dashboard/AdminCategories";
import { requireRole } from "@/lib/auth-guard";

export const metadata = {
  title: "Categories",
};

export default async function AdminCategoriesPage() {
  await requireRole("admin");

  return <AdminCategories />;
}
