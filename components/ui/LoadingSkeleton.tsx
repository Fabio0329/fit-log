"use client";

import type { FC } from "react";
import Skeleton from "react-loading-skeleton";

type LoadingSkeletonProps = {
  // What's loading, for screen readers: "Loading account".
  label: string;
  width?: string | number;
  height?: string | number;
  borderRadius?: string | number;
  // Lines of placeholder, e.g. 2 for a name and an email.
  count?: number;
  className?: string;
};

// A grey placeholder shaped like the content on its way, shown as a
// <Suspense> fallback. Screen readers hear `label` (role="status") instead
// of the shape, which is hidden from them. Colors come from the design
// tokens (globals.css); the shimmer stops under reduced motion.
// A client component because the library reads React context.
export const LoadingSkeleton: FC<LoadingSkeletonProps> = ({
  label,
  ...shape
}) => {
  return (
    <div role="status">
      <span className="sr-only">{label}</span>
      <span aria-hidden="true">
        <Skeleton {...shape} />
      </span>
    </div>
  );
};
