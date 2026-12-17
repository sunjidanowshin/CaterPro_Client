import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth-guard";
import { getDashboardPath } from "@/lib/validation";

export const metadata = {
  title: "Dashboard | CaterPro",
};

export default async function DashboardPage() {
  const session = await requireUser();
  redirect(getDashboardPath(session.user.role));
}
