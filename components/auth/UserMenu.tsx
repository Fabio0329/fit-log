import Link from "next/link";
import type { FC } from "react";
import { SignOutButton } from "@/components/auth/SignOutButton";
import { getSession } from "@/server/auth/session";

// The header's account area: who's signed in (linking to /settings) and a
// sign-out button, or a link to sign in. Reads the request's cookie, so the
// header renders it inside <Suspense>.
export const UserMenu: FC = async () => {
  const session = await getSession();

  if (!session) {
    return (
      <Link
        href="/sign-in"
        className="rounded-md border border-border px-3 py-1.5 hover:bg-surface"
      >
        Sign in
      </Link>
    );
  }

  return (
    <>
      <Link href="/settings" className="font-medium hover:underline">
        {session.user.name}
      </Link>
      <SignOutButton />
    </>
  );
};
