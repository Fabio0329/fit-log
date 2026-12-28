// The parts of Better Auth's config that differ between local, production,
// and a Vercel preview: the app's own address, and the OAuth proxy that
// lets previews use Google sign-in.
//
// Google returns only to addresses registered in its console, and each
// preview has a new one. So a preview sends Google to production instead:
// production trades Google's code for the profile and passes it back to
// the preview, sealed with OAUTH_PROXY_SECRET and valid for 60 seconds.
// The preview then applies ALLOWED_EMAILS and creates the session in its
// own database; production creates nothing for it.
import "server-only";

import type { BetterAuthOptions } from "better-auth";
import { oAuthProxy } from "better-auth/plugins/oauth-proxy";
import type { Env } from "@/server/env-schema";

type DeploymentAuthOptions = Required<
  Pick<BetterAuthOptions, "baseURL" | "plugins">
>;

export const deploymentAuthOptions = (env: Env): DeploymentAuthOptions => {
  if (env.VERCEL_ENV === "preview") {
    return {
      // This deployment's own hosts, exactly: its unique address and its
      // branch address. Not a wildcard like "musclememory-*.vercel.app",
      // which anyone could match by naming a Vercel project that way.
      baseURL: {
        allowedHosts: [env.VERCEL_URL, env.VERCEL_BRANCH_URL].filter((host) => {
          return host !== undefined;
        }),
        protocol: "https",
      },
      plugins: [
        oAuthProxy({
          productionURL: env.OAUTH_PROXY_PRODUCTION_URL,
          secret: env.OAUTH_PROXY_SECRET,
        }),
      ],
    };
  }

  // server/env-schema.ts requires it outside previews; this tells
  // TypeScript, and guards against the two ever disagreeing.
  if (env.BETTER_AUTH_URL === undefined) {
    throw new Error("BETTER_AUTH_URL is required outside Vercel previews");
  }

  return {
    baseURL: env.BETTER_AUTH_URL,
    // Production completes previews' sign-ins, so it needs the plugin and
    // the shared secret; its own sign-ins don't go through the proxy.
    // Locally there's no secret and no proxy.
    plugins: env.OAUTH_PROXY_SECRET
      ? [oAuthProxy({ secret: env.OAUTH_PROXY_SECRET })]
      : [],
  };
};
