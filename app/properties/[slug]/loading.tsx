export default function PropertyLoading() {
  return (
    <div className="min-w-0">
      <div className="h-10 w-24 animate-pulse rounded-full bg-line" />
      <div className="mt-4 grid min-w-0 gap-6 lg:grid-cols-[1.2fr_0.8fr]">
        <div className="min-w-0">
          <div className="h-72 animate-pulse rounded-2xl bg-line sm:h-96" />
          <div className="mt-5 h-8 w-3/4 animate-pulse rounded-lg bg-line" />
          <div className="mt-2 h-4 w-1/2 animate-pulse rounded-lg bg-line" />
          <div className="mt-4 h-4 w-full animate-pulse rounded-lg bg-line" />
          <div className="mt-2 h-4 w-5/6 animate-pulse rounded-lg bg-line" />
        </div>
        <div className="h-fit rounded-2xl bg-velvet p-5">
          <div className="h-8 w-1/2 animate-pulse rounded-lg bg-white/20" />
          <div className="mt-4 h-24 animate-pulse rounded-xl bg-white/20" />
          <div className="mt-4 h-12 animate-pulse rounded-full bg-white/20" />
        </div>
      </div>
    </div>
  );
}
