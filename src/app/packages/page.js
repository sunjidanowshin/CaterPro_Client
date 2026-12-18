import { Suspense } from "react";
import PackagesBrowser from "@/components/packages/PackagesBrowser";
import { PackageCardSkeleton, Skeleton } from "@/components/ui/Skeleton";

export const metadata = {
  title: "Catering packages",
  description:
    "Search and compare catering packages by category, price, and menu details.",
};

function PackagesFallback() {
  return (
    <main className="flex-1 bg-base-200">
      <section className="border-b border-base-300 bg-base-100">
        <div className="mx-auto w-full max-w-6xl px-4 py-12 sm:px-6 lg:py-16">
          <Skeleton className="h-6 w-40 rounded-full" />
          <Skeleton className="mt-5 h-12 w-full max-w-xl" />
          <Skeleton className="mt-4 h-5 w-full max-w-2xl" />
        </div>
      </section>
      <section className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6 lg:py-10">
        <Skeleton className="h-40 w-full rounded-box" />
        <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, index) => (
            <PackageCardSkeleton key={index} />
          ))}
        </div>
      </section>
    </main>
  );
}

export default function PackagesPage() {
  return (
    <Suspense fallback={<PackagesFallback />}>
      <PackagesBrowser />
    </Suspense>
  );
}
