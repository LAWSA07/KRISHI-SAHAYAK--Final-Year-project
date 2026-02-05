import { cn } from "../../lib/cn";

export interface SkeletonProps {
  className?: string;
  variant?: "text" | "circular" | "rectangular" | "card" | "result";
}

/** Single line skeleton */
export function Skeleton({ className, variant = "rectangular" }: SkeletonProps) {
  return (
    <div
      className={cn(
        "animate-pulse rounded-md bg-white/15",
        variant === "circular" && "rounded-full aspect-square",
        variant === "text" && "h-4",
        variant === "rectangular" && "h-10",
        variant === "card" && "h-32",
        variant === "result" && "h-24",
        className
      )}
      aria-hidden
    />
  );
}

/** Crop recommendation result skeleton */
export function CropResultSkeleton() {
  return (
    <div className="space-y-4 animate-pulse">
      <div className="rounded-glass border border-glass-border bg-white/10 p-6">
        <div className="h-6 w-3/4 rounded bg-white/15 mb-4" />
        <div className="h-4 w-1/3 rounded bg-white/15 mb-6" />
        <div className="space-y-2 mb-4">
          <div className="h-3 w-full rounded bg-white/15" />
          <div className="h-3 w-[83%] rounded bg-white/15" />
          <div className="h-3 w-2/3 rounded bg-white/15" />
        </div>
        <div className="mt-6 space-y-2">
          <div className="h-4 w-1/4 rounded bg-white/15" />
          <div className="h-3 w-full rounded bg-white/15" />
          <div className="h-3 w-4/5 rounded bg-white/15" />
          <div className="h-3 w-3/5 rounded bg-white/15" />
        </div>
      </div>
    </div>
  );
}

/** Disease detection result skeleton */
export function DiseaseResultSkeleton() {
  return (
    <div className="space-y-4 animate-pulse">
      <div className="rounded-glass border border-glass-border bg-white/10 p-6">
        <div className="h-6 w-2/3 rounded bg-white/15 mb-3" />
        <div className="h-3 w-full rounded-full bg-white/15 mb-4" />
        <div className="h-4 w-1/4 rounded bg-white/15 mb-4" />
        <div className="space-y-2 mb-4">
          <div className="h-3 w-full rounded bg-white/15" />
          <div className="h-3 w-4/5 rounded bg-white/15" />
        </div>
        <div className="mt-6 space-y-2">
          <div className="h-4 w-1/5 rounded bg-white/15" />
          <div className="h-3 w-full rounded bg-white/15" />
          <div className="h-3 w-4/5 rounded bg-white/15" />
        </div>
        <div className="mt-4 space-y-2">
          <div className="h-4 w-1/5 rounded bg-white/15" />
          <div className="h-3 w-3/4 rounded bg-white/15" />
        </div>
      </div>
    </div>
  );
}

/** Ask AI response skeleton */
export function AskResultSkeleton() {
  return (
    <div className="space-y-3 animate-pulse">
      <div className="flex justify-end">
        <div className="h-12 w-2/3 rounded-card bg-accent/20" />
      </div>
      <div className="flex justify-start">
        <div className="space-y-2 w-4/5">
          <div className="h-3 w-full rounded bg-white/15" />
          <div className="h-3 w-4/5 rounded bg-white/15" />
          <div className="h-3 w-2/3 rounded bg-white/15" />
          <div className="h-3 w-1/2 rounded bg-white/15" />
        </div>
      </div>
    </div>
  );
}

/** Form skeleton (for crop form loading) */
export function FormSkeleton() {
  return (
    <div className="space-y-4 animate-pulse">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 9 }).map((_, i) => (
          <div key={i} className="space-y-2">
            <div className="h-4 w-1/3 rounded bg-white/15" />
            <div className="h-10 w-full rounded-card bg-white/15" />
          </div>
        ))}
      </div>
      <div className="h-12 w-32 rounded-card bg-white/15" />
    </div>
  );
}

export default Skeleton;
