import type { Metadata } from "next";
import { Suspense } from "react";
import { AccountSummary } from "@/components/settings/AccountSummary";
import { AccountSummarySkeleton } from "@/components/settings/AccountSummarySkeleton";

export const metadata: Metadata = {
  title: "Settings",
};

// Static shell; the account details stream in per request inside <Suspense>.
// Units, targets, and data export arrive here in later phases.
export default function SettingsPage() {
  return (
    <section>
      <h1 className="text-3xl font-semibold tracking-tight">Settings</h1>
      <h2 className="mt-8 text-xl font-semibold">Account</h2>
      <Suspense fallback={<AccountSummarySkeleton />}>
        <AccountSummary />
      </Suspense>
    </section>
  );
}
