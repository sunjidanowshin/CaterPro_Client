import CustomerBookings from "@/components/dashboard/CustomerBookings";
import { requireRole } from "@/lib/auth-guard";

export const metadata = {
  title: "My Bookings",
};

export default async function CustomerBookingsPage() {
  await requireRole("customer");

  return <CustomerBookings />;
}
