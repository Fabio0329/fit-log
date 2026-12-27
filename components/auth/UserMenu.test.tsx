import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { axe } from "@/test/vitest/axe";
import { UserMenu } from "./UserMenu";

// Stand-ins for the server session and the browser auth client, so the test
// controls who's "signed in" and nothing reaches a server.
const { getSession } = vi.hoisted(() => {
  return { getSession: vi.fn() };
});
vi.mock("@/server/auth/session", () => {
  return { getSession };
});
vi.mock("@/lib/auth/client", () => {
  return { authClient: { signOut: vi.fn() } };
});
vi.mock("next/navigation", () => {
  return { useRouter: () => ({ refresh: vi.fn() }) };
});

// UserMenu is an async server component: await it to get the markup, then
// render that.
const renderUserMenu = async () => {
  return render(await UserMenu({}));
};

const signedIn = { user: { name: "Fabio" }, session: {} };

beforeEach(() => {
  getSession.mockReset();
});

describe("UserMenu", () => {
  it("links to sign in when signed out", async () => {
    getSession.mockResolvedValue(null);
    await renderUserMenu();

    expect(screen.getByRole("link", { name: "Sign in" })).toHaveAttribute(
      "href",
      "/sign-in",
    );
    expect(screen.queryByRole("button", { name: "Sign out" })).toBeNull();
  });

  it("shows the user's name and offers sign-out when signed in", async () => {
    getSession.mockResolvedValue(signedIn);
    await renderUserMenu();

    expect(screen.getByText("Fabio")).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "Sign in" })).toBeNull();
    expect(
      screen.getByRole("button", { name: "Sign out" }),
    ).toBeInTheDocument();
  });

  it.each([
    { state: "signed out", session: null },
    { state: "signed in", session: signedIn },
  ])("has no accessibility violations when $state", async ({ session }) => {
    getSession.mockResolvedValue(session);
    const { container } = await renderUserMenu();
    expect(await axe(container)).toHaveNoViolations();
  });
});
