import { expect, test } from "@playwright/test";

// Against the real production build and the test database: the endpoint
// the deploy jobs check after every deploy.
test("/api/health reports ok when the database is reachable", async ({
  request,
}) => {
  const response = await request.get("/api/health");

  expect(response.status()).toBe(200);
  expect(await response.json()).toEqual({ status: "ok" });
  expect(response.headers()["cache-control"]).toBe("no-store");
});
