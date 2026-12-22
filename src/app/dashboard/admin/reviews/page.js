import AdminReviews from "@/components/dashboard/AdminReviews";
import { requireRole } from "@/lib/auth-guard";

export const metadata = {
  title: "Reviews",
};

export default async function AdminReviewsPage() {
  await requireRole("admin");

  return <AdminReviews />;
}
