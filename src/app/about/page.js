import SitePage from "@/components/SitePage";

export const metadata = {
  title: "About Us | CaterPro",
  description: "Learn more about CaterPro.",
};

export default function AboutPage() {
  return (
    <SitePage
      eyebrow="About us"
      title="About CaterPro"
      description="CaterPro helps customers plan, book, and manage catering services in one simple place. More about our story is coming soon."
    />
  );
}
