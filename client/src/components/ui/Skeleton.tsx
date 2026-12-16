import React from 'react';

export function ProfileCardSkeleton() {
  return (
    <div className="overflow-hidden rounded-3xl border border-border-soft bg-white shadow-card">
      <div className="aspect-[4/4.3] w-full animate-pulse bg-rose-soft/40" />
      <div className="space-y-3 p-5">
        <div className="h-5 w-2/3 animate-pulse rounded-lg bg-rose-soft/50" />
        <div className="h-3.5 w-1/2 animate-pulse rounded-lg bg-rose-soft/30" />
        <div className="h-3.5 w-3/4 animate-pulse rounded-lg bg-rose-soft/30" />
        <div className="flex gap-2 pt-2">
          <div className="h-9 flex-1 animate-pulse rounded-xl bg-rose-soft/40" />
          <div className="h-9 flex-1 animate-pulse rounded-xl bg-rose-soft/60" />
        </div>
      </div>
    </div>
  );
}
