import ManagerEvents from "@/components/dashboard/ManagerEvents";
import { requireRole } from "@/lib/auth-guard";

export const metadata = {
  title: "Confirmed Events",
};

export default async function ManagerEventsPage() {
  await requireRole("manager");

  return <ManagerEvents />;
}
