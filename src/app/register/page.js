import AuthCard from "@/components/AuthCard";
import RegisterForm from "@/components/RegisterForm";
import { redirectIfAuthenticated } from "@/lib/auth-guard";

export const metadata = {
  title: "Register | CaterPro",
  description: "Create your CaterPro account.",
};

export const dynamic = "force-dynamic";

export default async function RegisterPage() {
  await redirectIfAuthenticated();

  return (
    <AuthCard
      eyebrow="Join CaterPro"
      title="Create your account"
      subtitle="Register as a customer to start planning and booking catering services."
    >
      <RegisterForm />
    </AuthCard>
  );
}
