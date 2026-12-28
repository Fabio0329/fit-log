import { betterAuth } from "better-auth";
import { memoryAdapter } from "better-auth/adapters/memory";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { Env } from "@/server/env-schema";
import { allowOnlyEmails } from "./allowlist";
import { deploymentAuthOptions } from "./deployment";

vi.mock("server-only", () => {
  return {};
});

// A Google sign-in on a preview, end to end: a preview and a production
// Better Auth instance, each with the options deploymentAuthOptions gives
// it and its own in-memory database, and a fake Google token endpoint.
// The browser's part (following redirects) is played by the test.

const productionUrl = "https://musclememory-umber.vercel.app";
const previewUrl = "https://musclememory-abc123.vercel.app";
const proxySecret = "p".repeat(32);

const common = {
  DATABASE_URL: "postgresql://user:pass@localhost:5434/db",
  GOOGLE_CLIENT_ID: "123.apps.googleusercontent.com",
  GOOGLE_CLIENT_SECRET: "google-secret",
  ALLOWED_EMAILS: ["me@example.com"],
} satisfies Partial<Env>;

type Tables = Record<string, Record<string, unknown>[]>;

const createInstance = (env: Env) => {
  const tables: Tables = {
    user: [],
    session: [],
    account: [],
    verification: [],
  };
  const auth = betterAuth({
    secret: env.BETTER_AUTH_SECRET,
    database: memoryAdapter(tables),
    socialProviders: {
      google: {
        clientId: env.GOOGLE_CLIENT_ID,
        clientSecret: env.GOOGLE_CLIENT_SECRET,
      },
    },
    user: { validateUserInfo: allowOnlyEmails(env.ALLOWED_EMAILS) },
    rateLimit: { enabled: false },
    ...deploymentAuthOptions(env),
  });
  return { auth, tables };
};

const base64url = (value: object) => {
  return Buffer.from(JSON.stringify(value)).toString("base64url");
};

// Google's token endpoint, answering any code with an ID token for
// `email`. Any other network call fails the test.
const fakeGoogle = (email: string) => {
  vi.spyOn(globalThis, "fetch").mockImplementation(async (input) => {
    const url = input instanceof Request ? input.url : String(input);
    if (!url.startsWith("https://oauth2.googleapis.com/token")) {
      throw new Error(`Unexpected network call: ${url}`);
    }
    const now = Math.floor(Date.now() / 1000);
    const idToken = [
      base64url({ alg: "RS256" }),
      base64url({
        iss: "https://accounts.google.com",
        aud: common.GOOGLE_CLIENT_ID,
        sub: "google-user-1",
        email,
        email_verified: true,
        name: "Me",
        iat: now,
        exp: now + 3600,
      }),
      "signature",
    ].join(".");
    return Response.json({
      access_token: "access-token",
      id_token: idToken,
      expires_in: 3600,
      token_type: "Bearer",
      scope: "openid email profile",
    });
  });
};

const signInOnPreview = async ({
  email,
  productionProxySecret = proxySecret,
}: {
  email: string;
  productionProxySecret?: string;
}) => {
  const preview = createInstance({
    ...common,
    BETTER_AUTH_SECRET: "a".repeat(32),
    VERCEL_ENV: "preview",
    VERCEL_URL: new URL(previewUrl).host,
    OAUTH_PROXY_SECRET: proxySecret,
    OAUTH_PROXY_PRODUCTION_URL: productionUrl,
  });
  const production = createInstance({
    ...common,
    BETTER_AUTH_SECRET: "b".repeat(32),
    VERCEL_ENV: "production",
    BETTER_AUTH_URL: productionUrl,
    OAUTH_PROXY_SECRET: productionProxySecret,
  });
  fakeGoogle(email);

  // 1. "Continue with Google" on the preview, as SignInButton sends it.
  const start = await preview.auth.handler(
    new Request(`${previewUrl}/api/auth/sign-in/social`, {
      method: "POST",
      headers: { origin: previewUrl, "content-type": "application/json" },
      body: JSON.stringify({
        provider: "google",
        callbackURL: "/settings",
        errorCallbackURL: "/sign-in",
      }),
    }),
  );
  const { url } = (await start.json()) as { url: string };
  const google = new URL(url);

  // 2. Google sends the browser to the redirect_uri, with a code.
  const callback = new URL(google.searchParams.get("redirect_uri") ?? "");
  callback.searchParams.set("code", "google-code");
  callback.searchParams.set("state", google.searchParams.get("state") ?? "");
  const atProduction = await production.auth.handler(new Request(callback));
  const handoff = atProduction.headers.get("location") ?? "";

  // 3. Production sends the browser back to the preview.
  const atPreview = handoff.startsWith(previewUrl)
    ? await preview.auth.handler(new Request(handoff))
    : undefined;

  return { google, handoff, atPreview, preview, production };
};

afterEach(() => {
  vi.restoreAllMocks();
});

describe("Google sign-in on a preview, through production", () => {
  it("signs an allowed account in on the preview only", async () => {
    const { google, handoff, atPreview, preview, production } =
      await signInOnPreview({ email: "me@example.com" });

    // Google is told to return to production, the registered address.
    expect(google.origin).toBe("https://accounts.google.com");
    expect(google.searchParams.get("redirect_uri")).toBe(
      `${productionUrl}/api/auth/callback/google`,
    );
    // Production passes the sealed profile back to the preview...
    expect(handoff).toMatch(
      new RegExp(`^${previewUrl}/api/auth/callback/google/oauth-proxy\\?`),
    );
    expect(new URL(handoff).searchParams.get("profile")).toBeTruthy();
    // ...which signs the user in and returns to the page they started from.
    expect(atPreview?.status).toBe(302);
    expect(atPreview?.headers.get("location")).toBe("/settings");
    expect(atPreview?.headers.get("set-cookie")).toContain(
      "better-auth.session_token=",
    );
    expect(preview.tables.user).toHaveLength(1);
    expect(preview.tables.session).toHaveLength(1);
    // Production keeps nothing.
    expect(production.tables.user).toHaveLength(0);
    expect(production.tables.session).toHaveLength(0);
  });

  it("refuses an account outside ALLOWED_EMAILS on the preview", async () => {
    const { atPreview, preview } = await signInOnPreview({
      email: "stranger@example.com",
    });

    expect(atPreview?.headers.get("location")).toMatch(
      /^\/sign-in\?error=email_not_allowed/,
    );
    expect(preview.tables.user).toHaveLength(0);
  });

  it("fails when production's proxy secret doesn't match", async () => {
    const { handoff, atPreview, preview } = await signInOnPreview({
      email: "me@example.com",
      productionProxySecret: "x".repeat(32),
    });

    expect(handoff).toMatch(new RegExp(`^${productionUrl}/api/auth/error`));
    expect(atPreview).toBeUndefined();
    expect(preview.tables.user).toHaveLength(0);
  });
});
