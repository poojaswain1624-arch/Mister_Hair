export default function AdminLoading() {
  return (
    <div className="cms-admin overflow-x-clip">
      {/* Desktop fixed 240px left sidebar skeleton */}
      <aside className="hidden lg:fixed lg:inset-y-0 lg:left-0 lg:z-40 lg:block lg:w-[240px] lg:border-r lg:border-[#DDE3E7] lg:bg-white">
        <div className="flex h-16 items-center gap-2.5 border-b border-[#DDE3E7] px-5">
          <span className="flex h-8 w-8 items-center justify-center rounded-[8px] bg-[#0F4C5C] text-[13px] font-bold text-white">
            MH
          </span>
          <span className="font-sans text-[17px] font-bold tracking-tight text-[#16232B]">
            Mister Hair
          </span>
          <span className="rounded-md bg-[#E36F47]/12 px-1.5 py-0.5 text-[11px] font-semibold text-[#E36F47]">
            CMS
          </span>
        </div>

        <div className="space-y-1.5 p-3">
          {Array.from({ length: 9 }).map((_, idx) => (
            <div
              key={idx}
              className="h-10 animate-pulse rounded-[8px] bg-[#F6F8F9]"
            />
          ))}
        </div>
      </aside>

      {/* Mobile header skeleton */}
      <div className="flex h-14 items-center border-b border-[#DDE3E7] bg-white px-4 lg:hidden">
        <div className="h-7 w-36 animate-pulse rounded-[6px] bg-[#F6F8F9]" />
      </div>

      {/* Main content area skeleton matching max-w-[1440px] p-4/6/8 */}
      <div className="min-h-screen lg:pl-[240px]">
        <div className="mx-auto max-w-[1440px] p-4 sm:p-6 lg:p-8">
          <div className="mb-6 border-b border-[#DDE3E7] pb-5">
            <div className="mb-2 h-3.5 w-32 animate-pulse rounded bg-[#E36F47]/20" />
            <div className="h-8 w-64 animate-pulse rounded-[8px] bg-[#DDE3E7]/70" />
            <div className="mt-2 h-4 w-96 max-w-full animate-pulse rounded bg-[#DDE3E7]/50" />
          </div>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-[300px_minmax(0,1fr)]">
            <div className="h-[460px] animate-pulse rounded-[12px] border border-[#DDE3E7] bg-white" />
            <div className="space-y-5">
              <div className="h-20 animate-pulse rounded-[12px] border border-[#DDE3E7] bg-white" />
              <div className="h-64 animate-pulse rounded-[12px] border border-[#DDE3E7] bg-white" />
              <div className="h-48 animate-pulse rounded-[12px] border border-[#DDE3E7] bg-white" />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
