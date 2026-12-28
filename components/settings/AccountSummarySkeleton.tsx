import type { FC } from "react";
import { LoadingSkeleton } from "@/components/ui/LoadingSkeleton";

// Stands in for AccountSummary while the session is checked: two lines
// where the name and email will be.
export const AccountSummarySkeleton: FC = () => {
  return (
    <div className="mt-6 max-w-md">
      <LoadingSkeleton
        label="Loading account details"
        count={2}
        height="1.25rem"
        className="mb-2"
      />
    </div>
  );
};
