import { beforeEach, describe, expect, it, vi } from "vitest";
import { GET } from "./route";

const { databaseIsReachable } = vi.hoisted(() => {
  return { databaseIsReachable: vi.fn() };
});
vi.mock("@/server/health/queries", () => {
  return { databaseIsReachable };
});
vi.mock("next/server", () => {
  return { connection: async () => {} };
});

beforeEach(() => {
  databaseIsReachable.mockReset();
});

describe("GET /api/health", () => {
  it("answers 200 ok when the database is reachable", async () => {
    databaseIsReachable.mockResolvedValue(true);

    const response = await GET();

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ status: "ok" });
    expect(response.headers.get("Cache-Control")).toBe("no-store");
  });

  it("answers 503 error, with no details, when it isn't", async () => {
    databaseIsReachable.mockResolvedValue(false);

    const response = await GET();

    expect(response.status).toBe(503);
    expect(await response.json()).toEqual({ status: "error" });
  });
});
