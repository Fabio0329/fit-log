// Server environment variables, checked once when the server first loads
// this file. A missing or malformed value stops the app with a clear message
// instead of failing later on the first query. Server-only, so neither the
// values nor Zod itself are ever bundled for the browser. The rules are in
// server/env-schema.ts.
import "server-only";

import { parseEnv } from "@/server/env-schema";

// Typed and validated. ALLOWED_EMAILS is a list of lowercase addresses.
export const env = parseEnv(process.env);
