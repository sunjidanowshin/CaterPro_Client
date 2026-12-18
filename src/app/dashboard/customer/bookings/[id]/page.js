import BookingDetails from "@/components/dashboard/BookingDetails";
import { requireRole } from "@/lib/auth-guard";

export const metadata = {
  title: "Booking Details",
};

export default async function CustomerBookingDetailsPage({ params }) {
  await requireRole("customer");
  const { id } = await params;

  return <BookingDetails bookingId={id} />;
}
