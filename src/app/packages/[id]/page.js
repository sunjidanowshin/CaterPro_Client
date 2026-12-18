import PackageDetail from "@/components/packages/PackageDetail";

export const metadata = {
  title: "Package details",
  description: "View full menu details and book a CaterPro catering package.",
};

export default async function PackageDetailPage({ params }) {
  const { id } = await params;

  return <PackageDetail packageId={id} />;
}
