export function ProductCardSkeleton() {
  return (
    <div className="animate-pulse" aria-hidden>
      <div className="aspect-[4/5] bg-mist" />
      <div className="mt-3 h-3 w-2/3 bg-mist" />
      <div className="mt-2 h-3 w-1/3 bg-mist" />
    </div>
  );
}

export function ProductRailSkeleton({ count = 4 }: { count?: number }) {
  return (
    <div className="no-scrollbar flex gap-3 md:gap-5 overflow-hidden -mx-4 px-4 md:mx-0 md:px-0" role="status" aria-label="Loading products">
      {Array.from({ length: count }, (_, i) => (
        <div key={i} className="snap-start shrink-0 w-[68%] sm:w-[42%] md:w-[30%] lg:w-[23%]">
          <ProductCardSkeleton />
        </div>
      ))}
    </div>
  );
}

export function ProductGridSkeleton({ count = 8, className = 'grid grid-cols-2 md:grid-cols-3 gap-x-3 gap-y-10 md:gap-x-5' }: { count?: number; className?: string }) {
  return (
    <div className={className} role="status" aria-label="Loading products">
      {Array.from({ length: count }, (_, i) => (
        <ProductCardSkeleton key={i} />
      ))}
    </div>
  );
}

export function ProductPageSkeleton() {
  return (
    <div className="mx-auto max-w-[1600px] md:px-8 pb-20" role="status" aria-label="Loading product">
      <div className="hidden md:block h-4 w-48 bg-mist my-5 animate-pulse" />
      <div className="grid lg:grid-cols-[1.35fr_1fr] gap-6 lg:gap-14">
        <div className="aspect-[4/5] bg-mist animate-pulse" />
        <div className="px-4 md:px-0 py-8 space-y-4 animate-pulse">
          <div className="h-4 w-24 bg-mist" />
          <div className="h-10 w-3/4 bg-mist" />
          <div className="h-5 w-32 bg-mist" />
          <div className="h-24 w-full bg-mist" />
          <div className="h-12 w-40 bg-mist" />
        </div>
      </div>
    </div>
  );
}
