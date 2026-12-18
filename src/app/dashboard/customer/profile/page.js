import ProfileForm from "@/components/dashboard/ProfileForm";
import { requireRole } from "@/lib/auth-guard";

export const metadata = {
  title: "My Profile",
};

export default async function CustomerProfilePage() {
  const session = await requireRole("customer");

  return <ProfileForm role="customer" user={session.user} />;
}
