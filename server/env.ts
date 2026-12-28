// Server environment variables, checked once when the server first loads
// this file. A missing or malformed value stops the app with a clear message
// instead of failing later on the first query. Server-only, so neither the
// values nor Zod itself are ever bundled for the browser.
import "server-only";

import { z } from "zod";

const envSchema = z.object({
  // Any postgres:// or postgresql:// URL, e.g. the local one in .env.example.
  DATABASE_URL: z.url({ protocol: /^postgres(ql)?$/ }),

  // Signs session cookies. Better Auth itself warns below 32 characters;
  // here it's a hard stop.
  BETTER_AUTH_SECRET: z
    .string()
    .min(32, "Must be at least 32 characters; see .env.example"),
  // The app's own address, e.g. http://localhost:3000.
  BETTER_AUTH_URL: z.url({ protocol: /^https?$/ }),

  // The OAuth client from Google Cloud Console. The ID is public; the
  // secret must never reach the browser (this file is server-only).
  GOOGLE_CLIENT_ID: z
    .string()
    .trim()
    .endsWith(
      ".apps.googleusercontent.com",
      "Must be the OAuth client ID from Google Cloud Console",
    ),
  GOOGLE_CLIENT_SECRET: z
    .string()
    .trim()
    .nonempty("Required; see .env.example"),

  // The Google accounts allowed to use the app, comma-separated. Anyone
  // else is refused at sign-in. At least one is required.
  ALLOWED_EMAILS: z
    .string()
    .transform((value) => {
      return value
        .split(",")
        .map((email) => {
          return email.trim().toLowerCase();
        })
        .filter((email) => {
          return email !== "";
        });
    })
    .pipe(
      z
        .array(z.email("Each entry must be an email address"))
        .nonempty("List at least one email; see .env.example"),
    ),
});

const result = envSchema.safeParse(process.env);

if (!result.success) {
  throw new Error(
    `Invalid environment variables (see .env.example):\n${z.prettifyError(result.error)}`,
  );
}

// Typed and validated: never undefined. ALLOWED_EMAILS is a list of
// lowercase addresses.
export const env = result.data;
