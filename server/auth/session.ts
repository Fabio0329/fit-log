// "Who's signed in?" for server components and server code: the single place
// that verifies sessions (Next's docs call this a Data Access Layer).
import "server-only";

import { headers } from "next/headers";
import { cache } from "react";
import { auth } from "@/server/auth/config";

// Reads the session cookie from the current request and looks it up in the
// database. Returns { user, session }, or null when signed out. cache() makes
// repeat calls within one request (header, page) share a single lookup.
// Reading the request makes the caller dynamic: with cacheComponents on,
// render it inside <Suspense>.
export const getSession = cache(async () => {
  return auth.api.getSession({ headers: await headers() });
});
