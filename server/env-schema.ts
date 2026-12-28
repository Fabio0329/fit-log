// The rules for the server's environment variables, as a pure function so
// tests can try each deployment's settings. server/env.ts applies it to
// process.env once at startup.
import "server-only";

import { z } from "zod";

// Hosts sometimes set a variable to "" rather than leaving it out; treat
// that as not set.
const optional = <T extends z.ZodType>(schema: T) => {
  return z.preprocess((value) => {
    return value === "" ? undefined : value;
  }, schema.optional());
};

const httpUrl = z.url({ protocol: /^https?$/ });

const envSchema = z
  .object({
    // Any postgres:// or postgresql:// URL, e.g. the local one in
    // .env.example.
    DATABASE_URL: z.url({ protocol: /^postgres(ql)?$/ }),

    // Signs session cookies. Better Auth itself warns below 32 characters;
    // here it's a hard stop.
    BETTER_AUTH_SECRET: z
      .string()
      .min(32, "Must be at least 32 characters; see .env.example"),
    // The app's own address, e.g. http://localhost:3000. Required
    // everywhere except a Vercel preview, whose address changes with every
    // deployment and comes from VERCEL_URL and VERCEL_BRANCH_URL instead.
    BETTER_AUTH_URL: optional(httpUrl),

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

    // Google sign-in on previews goes through production (Better Auth's
    // OAuth proxy). Production and every preview share this secret, which
    // seals the sign-in data passed between them. Required on Vercel.
    OAUTH_PROXY_SECRET: optional(
      z.string().min(32, "Must be at least 32 characters; see .env.example"),
    ),
    // Previews only: production's address, where Google returns to.
    OAUTH_PROXY_PRODUCTION_URL: optional(z.url({ protocol: /^https$/ })),

    // Set by Vercel itself on every deployment (system environment
    // variables); absent locally and in CI. The URLs are bare hosts, e.g.
    // musclememory-abc123.vercel.app.
    VERCEL_ENV: optional(z.enum(["production", "preview", "development"])),
    VERCEL_URL: optional(z.string()),
    VERCEL_BRANCH_URL: optional(z.string()),
  })
  // Rules that compare variables. `when` runs them even if a variable
  // above already failed, so one failed deploy lists every problem; by
  // default Zod skips them after the first failure. A failed variable may
  // hold its raw value here, so these rules only test for presence.
  .superRefine(
    (env, ctx) => {
      const requireVar = (key: keyof typeof env, why: string) => {
        if (env[key] === undefined) {
          ctx.addIssue({ code: "custom", path: [key], message: why });
        }
      };
      const forbidVar = (key: keyof typeof env, why: string) => {
        if (env[key] !== undefined) {
          ctx.addIssue({ code: "custom", path: [key], message: why });
        }
      };

      if (env.VERCEL_ENV === "preview") {
        forbidVar(
          "BETTER_AUTH_URL",
          "Leave unset on previews: their address comes from VERCEL_URL",
        );
        requireVar(
          "OAUTH_PROXY_SECRET",
          "Required on previews; see .env.example",
        );
        requireVar(
          "OAUTH_PROXY_PRODUCTION_URL",
          "Required on previews: production's address",
        );
        return;
      }

      requireVar("BETTER_AUTH_URL", "Required; see .env.example");
      forbidVar(
        "OAUTH_PROXY_PRODUCTION_URL",
        "Only for previews; production and local use BETTER_AUTH_URL",
      );
      if (env.VERCEL_ENV === "production") {
        // Production completes Google sign-ins for previews, so without the
        // secret every preview sign-in would fail.
        requireVar(
          "OAUTH_PROXY_SECRET",
          "Required in production; previews sign in through it",
        );
      }
    },
    {
      when: () => {
        return true;
      },
    },
  );

export type Env = z.infer<typeof envSchema>;

// Throws a readable list of every problem, so the app refuses to start.
export const parseEnv = (source: Record<string, string | undefined>): Env => {
  const result = envSchema.safeParse(source);

  if (!result.success) {
    throw new Error(
      `Invalid environment variables (see .env.example):\n${z.prettifyError(result.error)}`,
    );
  }

  return result.data;
};
