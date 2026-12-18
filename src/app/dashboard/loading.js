import Logo from "@/components/ui/Logo";

export default function DashboardLoading() {
  return (
    <main className="flex flex-1 items-center justify-center bg-base-200 px-4 py-20">
      <div className="w-full max-w-sm rounded-box border border-base-300 bg-base-100 p-8 text-center shadow-sm">
        <Logo size="md" href="" className="justify-center" />
        <div className="mt-6 flex items-center justify-center gap-3 text-sm text-base-content/65">
          <span className="loading loading-spinner loading-md text-primary" />
          Checking your session...
        </div>
        <p className="mt-2 text-xs text-base-content/50">
          Please wait while we load your dashboard.
        </p>
      </div>
    </main>
  );
}
