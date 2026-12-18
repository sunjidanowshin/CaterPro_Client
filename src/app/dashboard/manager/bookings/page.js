import ManagerBookings from "@/components/dashboard/ManagerBookings";
import { requireRole } from "@/lib/auth-guard";

export const metadata = {
  title: "Booking Requests",
};

export default async function ManagerBookingsPage() {
  await requireRole("manager");

  return <ManagerBookings />;
}
