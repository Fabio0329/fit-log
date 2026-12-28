import { describe, expect, it, vi } from "vitest";
import { parseEnv } from "./env-schema";

vi.mock("server-only", () => {
  return {};
});

const proxySecret = "p".repeat(32);
const productionUrl = "https://musclememory-umber.vercel.app";

// What every deployment shares; each test adds its own variables.
const common = {
  DATABASE_URL: "postgresql://user:pass@localhost:5434/db",
  BETTER_AUTH_SECRET: "s".repeat(32),
  GOOGLE_CLIENT_ID: "123.apps.googleusercontent.com",
  GOOGLE_CLIENT_SECRET: "google-secret",
  ALLOWED_EMAILS: "me@example.com",
};
const local = { ...common, BETTER_AUTH_URL: "http://localhost:3000" };
const production = {
  ...common,
  VERCEL_ENV: "production",
  VERCEL_URL: "musclememory-abc123.vercel.app",
  BETTER_AUTH_URL: productionUrl,
  OAUTH_PROXY_SECRET: proxySecret,
};
const preview = {
  ...common,
  VERCEL_ENV: "preview",
  VERCEL_URL: "musclememory-abc123.vercel.app",
  VERCEL_BRANCH_URL: "musclememory-git-branch.vercel.app",
  OAUTH_PROXY_SECRET: proxySecret,
  OAUTH_PROXY_PRODUCTION_URL: productionUrl,
};

describe("parseEnv", () => {
  it("accepts local settings without any proxy or Vercel variables", () => {
    const env = parseEnv(local);
    expect(env.BETTER_AUTH_URL).toBe("http://localhost:3000");
    expect(env.OAUTH_PROXY_SECRET).toBeUndefined();
    expect(env.VERCEL_ENV).toBeUndefined();
  });

  it("turns ALLOWED_EMAILS into a list of lowercase addresses", () => {
    expect(
      parseEnv({ ...local, ALLOWED_EMAILS: " Me@X.com , ,b@y.org " })
        .ALLOWED_EMAILS,
    ).toEqual(["me@x.com", "b@y.org"]);
    expect(() => {
      return parseEnv({ ...local, ALLOWED_EMAILS: " , " });
    }).toThrow("ALLOWED_EMAILS");
    expect(() => {
      return parseEnv({ ...local, ALLOWED_EMAILS: "not-an-email" });
    }).toThrow("ALLOWED_EMAILS");
  });

  it("requires BETTER_AUTH_URL outside previews, and treats '' as unset", () => {
    expect(() => {
      return parseEnv({ ...local, BETTER_AUTH_URL: undefined });
    }).toThrow("BETTER_AUTH_URL");
    expect(() => {
      return parseEnv({ ...local, BETTER_AUTH_URL: "" });
    }).toThrow("BETTER_AUTH_URL");
  });

  it("accepts production with the proxy secret", () => {
    expect(parseEnv(production)).toMatchObject({
      VERCEL_ENV: "production",
      BETTER_AUTH_URL: productionUrl,
      OAUTH_PROXY_SECRET: proxySecret,
    });
  });

  it("refuses production without the proxy secret previews depend on", () => {
    expect(() => {
      return parseEnv({ ...production, OAUTH_PROXY_SECRET: undefined });
    }).toThrow("Required in production");
  });

  it("accepts a preview without BETTER_AUTH_URL", () => {
    const env = parseEnv(preview);
    expect(env.BETTER_AUTH_URL).toBeUndefined();
    expect(env).toMatchObject({
      VERCEL_ENV: "preview",
      VERCEL_URL: "musclememory-abc123.vercel.app",
      VERCEL_BRANCH_URL: "musclememory-git-branch.vercel.app",
      OAUTH_PROXY_PRODUCTION_URL: productionUrl,
    });
  });

  it("refuses a preview that sets BETTER_AUTH_URL", () => {
    expect(() => {
      return parseEnv({ ...preview, BETTER_AUTH_URL: productionUrl });
    }).toThrow("Leave unset on previews");
  });

  it("refuses a preview missing either proxy setting", () => {
    expect(() => {
      return parseEnv({ ...preview, OAUTH_PROXY_SECRET: undefined });
    }).toThrow("Required on previews; see .env.example");
    expect(() => {
      return parseEnv({ ...preview, OAUTH_PROXY_PRODUCTION_URL: "" });
    }).toThrow("Required on previews: production's address");
  });

  it("requires an https production address and a long proxy secret", () => {
    expect(() => {
      return parseEnv({
        ...preview,
        OAUTH_PROXY_PRODUCTION_URL: "http://musclememory-umber.vercel.app",
      });
    }).toThrow("OAUTH_PROXY_PRODUCTION_URL");
    expect(() => {
      return parseEnv({ ...preview, OAUTH_PROXY_SECRET: "short" });
    }).toThrow("OAUTH_PROXY_SECRET");
  });

  it("reports every problem at once, not one round at a time", () => {
    // A preview missing both its Google and its proxy settings: one
    // deploy should name all four, not the Google ones first.
    const error = (() => {
      try {
        parseEnv({
          ...preview,
          GOOGLE_CLIENT_ID: undefined,
          GOOGLE_CLIENT_SECRET: undefined,
          OAUTH_PROXY_SECRET: undefined,
          OAUTH_PROXY_PRODUCTION_URL: undefined,
        });
      } catch (thrown) {
        return String(thrown);
      }
      return "";
    })();

    expect(error).toContain("GOOGLE_CLIENT_ID");
    expect(error).toContain("GOOGLE_CLIENT_SECRET");
    expect(error).toContain("Required on previews; see .env.example");
    expect(error).toContain("Required on previews: production's address");
  });

  it("keeps the production address setting to previews", () => {
    expect(() => {
      return parseEnv({ ...local, OAUTH_PROXY_PRODUCTION_URL: productionUrl });
    }).toThrow("Only for previews");
  });
});
