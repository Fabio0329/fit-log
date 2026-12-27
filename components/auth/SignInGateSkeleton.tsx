import type { FC } from "react";
import { LoadingSkeleton } from "@/components/ui/LoadingSkeleton";

// Stands in for SignInGate while it reads the session: the size of the
// "Continue with Google" button, in the same spot.
export const SignInGateSkeleton: FC = () => {
  return (
    <div className="mt-6">
      <LoadingSkeleton
        label="Loading sign-in"
        width="13rem"
        height="2.75rem"
        borderRadius="0.375rem"
      />
    </div>
  );
};
