import AdminBookings from "@/components/dashboard/AdminBookings";
import { requireRole } from "@/lib/auth-guard";

export const metadata = {
  title: "All Bookings",
};

export default async function AdminBookingsPage() {
  await requireRole("admin");

  return <AdminBookings />;
}
