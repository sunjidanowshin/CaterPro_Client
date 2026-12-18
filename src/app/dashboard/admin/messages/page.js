import AdminMessages from "@/components/dashboard/AdminMessages";
import { requireRole } from "@/lib/auth-guard";

export const metadata = {
  title: "Messages",
};

export default async function AdminMessagesPage() {
  await requireRole("admin");

  return <AdminMessages />;
}
