// Better Auth: Google sign-in, sessions, and accounts, stored in our own
// Postgres through Prisma. Server-only: it holds the secrets.
import "server-only";

import { betterAuth } from "better-auth";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { allowOnlyEmails } from "@/server/auth/allowlist";
import { deploymentAuthOptions } from "@/server/auth/deployment";
import { db } from "@/server/db/client";
import { env } from "@/server/env";

export const auth = betterAuth({
  secret: env.BETTER_AUTH_SECRET,
  // The app's own address and, on Vercel, the OAuth proxy that lets
  // previews use Google sign-in (see server/auth/deployment.ts).
  ...deploymentAuthOptions(env),
  database: prismaAdapter(db, { provider: "postgresql" }),
  socialProviders: {
    // Better Auth's built-in Google provider uses PKCE and fetches
    // Google's ID token straight from Google's token endpoint over HTTPS,
    // with our client secret, so no generic OIDC setup is needed. No
    // passwords are stored at all.
    google: {
      clientId: env.GOOGLE_CLIENT_ID,
      clientSecret: env.GOOGLE_CLIENT_SECRET,
      // Always show Google's account picker, so a phone signed in to
      // several Google accounts doesn't silently pick the wrong one.
      prompt: "select_account",
    },
  },
  user: {
    // Only the Google accounts in ALLOWED_EMAILS get in: checked when an
    // account would be created and on every sign-in.
    validateUserInfo: allowOnlyEmails(env.ALLOWED_EMAILS),
  },
  session: {
    // A sliding 30 days, so the phone at the gym stays signed in. Each visit
    // extends it, at most once a day.
    expiresIn: 60 * 60 * 24 * 30,
    updateAge: 60 * 60 * 24,
  },
  rateLimit: {
    // Better Auth limits sign-in requests per address. Counters live in the
    // database: on a serverless host each instance has its own memory, so
    // in-memory counters would barely limit anything.
    storage: "database",
  },
});
