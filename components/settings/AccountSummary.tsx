import type { FC } from "react";
import { requireSession } from "@/server/auth/session";

// The signed-in user's account details. Verifies the session on the server
// (proxy.ts only checked that a cookie exists), so /settings renders it
// inside <Suspense>.
export const AccountSummary: FC = async () => {
  const { user } = await requireSession("/settings");

  return (
    <dl className="mt-6 grid max-w-md grid-cols-[auto_1fr] gap-x-6 gap-y-2">
      <dt className="text-muted">Name</dt>
      <dd>{user.name}</dd>
      <dt className="text-muted">Email</dt>
      <dd className="break-all">{user.email}</dd>
    </dl>
  );
};
