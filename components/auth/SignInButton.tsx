"use client";

import type { FC } from "react";
import { authClient } from "@/lib/auth/client";

type SignInButtonProps = {
  // Already checked by safeCallbackPath() on the server.
  callbackURL: string;
};

// Starts the Google sign-in: Better Auth sends the browser to Google, then
// back to callbackURL. If it fails, Google and Better Auth send it back to
// /sign-in with ?error=<code> instead.
export const SignInButton: FC<SignInButtonProps> = ({ callbackURL }) => {
  const handleClick = async () => {
    await authClient.signIn.social({
      provider: "google",
      callbackURL,
      errorCallbackURL: "/sign-in",
    });
  };

  return (
    <button
      type="button"
      onClick={handleClick}
      className="min-h-11 rounded-md bg-accent px-4 py-2 font-medium text-on-accent"
    >
      Continue with Google
    </button>
  );
};
