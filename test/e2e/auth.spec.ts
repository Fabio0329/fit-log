import { expect, test } from "@playwright/test";
import { e2eEnv } from "./env";
import { signInAsNewUser, testDb, useOwnClientAddress } from "./test-auth";

test("Continue with Google sends the browser to Google with PKCE", async ({
  page,
  context,
}) => {
  await useOwnClientAddress(context);
  // Stop at Google's door: the test checks the request, never signs in.
  let googleUrl: URL | undefined;
  await page.route("https://accounts.google.com/**", async (route) => {
    googleUrl = new URL(route.request().url());
    await route.abort();
  });

  await page.goto("/sign-in?callbackURL=%2Fsettings");
  await page.getByRole("button", { name: "Continue with Google" }).click();

  await expect.poll(() => googleUrl?.pathname).toBe("/o/oauth2/v2/auth");
  const params = googleUrl!.searchParams;
  expect(params.get("client_id")).toBe(e2eEnv.GOOGLE_CLIENT_ID);
  expect(params.get("redirect_uri")).toBe(
    `${e2eEnv.BETTER_AUTH_URL}/api/auth/callback/google`,
  );
  expect(params.get("response_type")).toBe("code");
  expect(params.get("code_challenge_method")).toBe("S256");
  expect(params.get("code_challenge")).toBeTruthy();
  expect(params.get("prompt")).toBe("select_account");
});

test("a refused Google account comes back to a plain explanation", async ({
  page,
}) => {
  await page.goto("/sign-in?error=email_not_allowed");

  // Inside <main>: Next's route announcer is an (empty) alert too.
  await expect(page.getByRole("main").getByRole("alert")).toHaveText(
    "That Google account isn't allowed to use Muscle Memory.",
  );
});

test("signing out ends the session in the browser and the database", async ({
  page,
  context,
}) => {
  const user = await signInAsNewUser(context);
  await page.goto("/");

  await page.getByRole("button", { name: "Sign out" }).click();

  await expect(page.getByRole("link", { name: "Sign in" })).toBeVisible();
  expect(await testDb.sessionCount(user.id)).toBe(0);
  await page.goto("/settings");
  await expect(page).toHaveURL(/\/sign-in\?callbackURL=/);
});

test("a signed-in user sees their account on /settings", async ({
  page,
  context,
}) => {
  const user = await signInAsNewUser(context);

  await page.goto("/settings");

  await expect(page).toHaveURL("/settings");
  await expect(page.getByText(user.email)).toBeVisible();
  await expect(page.getByRole("link", { name: user.name })).toHaveAttribute(
    "href",
    "/settings",
  );
});

test("a signed-in visitor on /sign-in is sent straight on", async ({
  page,
  context,
}) => {
  await signInAsNewUser(context);

  await page.goto("/sign-in?callbackURL=%2Fsettings");

  await expect(page).toHaveURL("/settings");
});
