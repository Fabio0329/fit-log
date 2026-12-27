import type { Metadata } from "next";
import { Suspense } from "react";
import { SignInGate } from "@/components/auth/SignInGate";

export const metadata: Metadata = {
  title: "Sign in",
};

// Where protected pages send signed-out visitors (?callbackURL=… remembers
// the page), and where a failed Google sign-in comes back (?error=…).
// Static shell; the rest depends on the URL and the session.
export default function SignInPage(props: PageProps<"/sign-in">) {
  return (
    <section>
      <h1 className="text-3xl font-semibold tracking-tight">Sign in</h1>
      <p className="mt-3 text-muted">Use your Google account.</p>
      <Suspense fallback={<p className="mt-6 text-muted">Loading…</p>}>
        <SignInGate searchParams={props.searchParams} />
      </Suspense>
    </section>
  );
}
