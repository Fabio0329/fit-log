import { describe, expect, it, vi } from "vitest";
import type { Env } from "@/server/env-schema";
import { deploymentAuthOptions } from "./deployment";

vi.mock("server-only", () => {
  return {};
});

const proxySecret = "p".repeat(32);
const productionUrl = "https://musclememory-umber.vercel.app";

const common = {
  DATABASE_URL: "postgresql://user:pass@localhost:5434/db",
  BETTER_AUTH_SECRET: "s".repeat(32),
  GOOGLE_CLIENT_ID: "123.apps.googleusercontent.com",
  GOOGLE_CLIENT_SECRET: "google-secret",
  ALLOWED_EMAILS: ["me@example.com"],
} satisfies Partial<Env>;

const pluginIds = (options: ReturnType<typeof deploymentAuthOptions>) => {
  return options.plugins.map((plugin) => {
    return plugin.id;
  });
};

describe("deploymentAuthOptions", () => {
  it("runs locally at BETTER_AUTH_URL with no proxy", () => {
    const options = deploymentAuthOptions({
      ...common,
      BETTER_AUTH_URL: "http://localhost:3000",
    });

    expect(options.baseURL).toBe("http://localhost:3000");
    expect(options.plugins).toEqual([]);
  });

  it("refuses to run outside a preview without BETTER_AUTH_URL", () => {
    expect(() => {
      return deploymentAuthOptions(common);
    }).toThrow("BETTER_AUTH_URL is required outside Vercel previews");
  });

  it("runs production at its address, completing previews' sign-ins", () => {
    const options = deploymentAuthOptions({
      ...common,
      VERCEL_ENV: "production",
      BETTER_AUTH_URL: productionUrl,
      OAUTH_PROXY_SECRET: proxySecret,
    });

    expect(options.baseURL).toBe(productionUrl);
    expect(pluginIds(options)).toEqual(["oauth-proxy"]);
    expect(options.plugins[0]?.options).toEqual({ secret: proxySecret });
  });

  it("runs a preview at exactly its own hosts, signing in via production", () => {
    const options = deploymentAuthOptions({
      ...common,
      VERCEL_ENV: "preview",
      VERCEL_URL: "musclememory-abc123.vercel.app",
      VERCEL_BRANCH_URL: "musclememory-git-branch.vercel.app",
      OAUTH_PROXY_SECRET: proxySecret,
      OAUTH_PROXY_PRODUCTION_URL: productionUrl,
    });

    expect(options.baseURL).toEqual({
      allowedHosts: [
        "musclememory-abc123.vercel.app",
        "musclememory-git-branch.vercel.app",
      ],
      protocol: "https",
    });
    expect(pluginIds(options)).toEqual(["oauth-proxy"]);
    expect(options.plugins[0]?.options).toEqual({
      productionURL: productionUrl,
      secret: proxySecret,
    });
  });

  it("leaves out a branch address Vercel didn't provide", () => {
    const options = deploymentAuthOptions({
      ...common,
      VERCEL_ENV: "preview",
      VERCEL_URL: "musclememory-abc123.vercel.app",
      OAUTH_PROXY_SECRET: proxySecret,
      OAUTH_PROXY_PRODUCTION_URL: productionUrl,
    });

    expect(options.baseURL).toMatchObject({
      allowedHosts: ["musclememory-abc123.vercel.app"],
    });
  });
});
