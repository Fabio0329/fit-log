import { beforeEach, describe, expect, it, vi } from "vitest";
import { databaseIsReachable } from "./queries";

vi.mock("server-only", () => {
  return {};
});
const { queryRaw } = vi.hoisted(() => {
  return { queryRaw: vi.fn() };
});
vi.mock("@/server/db/client", () => {
  return { db: { $queryRaw: queryRaw } };
});

beforeEach(() => {
  queryRaw.mockReset();
  vi.spyOn(console, "error").mockImplementation(() => {});
});

describe("databaseIsReachable", () => {
  it("is true when a query succeeds", async () => {
    queryRaw.mockResolvedValue([{ "?column?": 1 }]);

    await expect(databaseIsReachable()).resolves.toBe(true);
  });

  it("is false, and logs why, when the database refuses", async () => {
    const refused = new Error("P1000: Authentication failed");
    queryRaw.mockRejectedValue(refused);

    await expect(databaseIsReachable()).resolves.toBe(false);
    expect(console.error).toHaveBeenCalledWith(
      "Health check: the database is unreachable",
      refused,
    );
  });
});
