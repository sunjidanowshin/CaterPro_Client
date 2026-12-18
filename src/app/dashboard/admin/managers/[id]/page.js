import ManagerDetail from "@/components/dashboard/ManagerDetail";
import { requireRole } from "@/lib/auth-guard";

export const metadata = {
  title: "Manager Details",
};

export default async function AdminManagerDetailPage({ params }) {
  await requireRole("admin");
  const { id } = await params;

  return <ManagerDetail managerId={id} />;
}
