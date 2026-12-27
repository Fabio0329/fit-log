import { redirect } from "next/navigation";
import type { FC } from "react";
import { SignInButton } from "@/components/auth/SignInButton";
import { signInErrorMessage } from "@/lib/auth/errors";
import { safeCallbackPath } from "@/lib/auth/redirect";
import { getSession } from "@/server/auth/session";

type SignInGateProps = {
  searchParams: PageProps<"/sign-in">["searchParams"];
};

// The request-dependent part of /sign-in: reads ?callbackURL=… and ?error=…
// and the session, so the page renders it inside <Suspense>.
export const SignInGate: FC<SignInGateProps> = async ({ searchParams }) => {
  const { callbackURL, error } = await searchParams;
  // Anyone can edit the URL: only a path on this site is accepted.
  const returnTo = safeCallbackPath(callbackURL);

  // Already signed in: nothing to do here, go where they were headed.
  if (await getSession()) {
    redirect(returnTo);
  }

  const errorMessage = signInErrorMessage(error);

  return (
    <div className="mt-6 flex flex-col items-start gap-4">
      {errorMessage ? (
        <p role="alert" className="font-medium text-danger">
          {errorMessage}
        </p>
      ) : null}
      <SignInButton callbackURL={returnTo} />
    </div>
  );
};
