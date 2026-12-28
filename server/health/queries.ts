// Whether the app can reach its database: used by /api/health, which the
// deploy jobs load after each deploy.
import "server-only";

import { db } from "@/server/db/client";

// Runs the cheapest possible query. Logs the reason on failure (visible in
// the host's logs) but never returns it, so a public endpoint can't leak
// connection details.
export const databaseIsReachable = async (): Promise<boolean> => {
  try {
    await db.$queryRaw`SELECT 1`;
    return true;
  } catch (error) {
    console.error("Health check: the database is unreachable", error);
    return false;
  }
};
