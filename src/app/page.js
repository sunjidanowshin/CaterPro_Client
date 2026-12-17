export default function Home() {
  return (
    <main className="relative flex min-h-screen flex-1 flex-col items-center justify-center overflow-hidden bg-base-100 px-4 text-center text-base-content sm:px-6">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-24 -top-32 h-80 w-80 rounded-full bg-base-200 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-36 -left-24 h-96 w-96 rounded-full bg-primary/10 blur-3xl"
      />

      <div className="relative flex w-full max-w-3xl flex-col items-center">
        <span className="badge badge-secondary badge-lg border-none px-4 text-xs font-medium uppercase tracking-[0.2em]">
          Catering, simplified
        </span>
        <h1 className="mt-6 font-serif text-5xl font-semibold tracking-tight text-primary sm:text-7xl lg:text-9xl">
          CaterPro
        </h1>
        <p className="mt-6 max-w-md text-base leading-relaxed text-base-content/75 sm:text-lg">
          Plan, book, and manage catering services in one place.
        </p>
      </div>
    </main>
  );
}
