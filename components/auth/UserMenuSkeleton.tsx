import type { FC } from "react";
import { LoadingSkeleton } from "@/components/ui/LoadingSkeleton";

// Stands in for UserMenu while the session loads: about the size of the
// "Sign in" link, so the header doesn't jump when it arrives.
export const UserMenuSkeleton: FC = () => {
  return (
    <LoadingSkeleton
      label="Loading account"
      width="4.5rem"
      height="2rem"
      borderRadius="0.375rem"
    />
  );
};
