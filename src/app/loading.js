export default function RootLoading() {
  return (
    <main className="flex flex-1 items-center justify-center bg-base-100 px-4 py-24">
      <div className="flex flex-col items-center gap-4">
        <span className="loading loading-spinner loading-lg text-primary" />
        <p className="text-sm font-medium text-base-content/60">Loading...</p>
      </div>
    </main>
  );
}
