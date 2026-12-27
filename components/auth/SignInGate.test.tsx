import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { axe } from "@/test/vitest/axe";
import { SignInGate } from "./SignInGate";

const { getSession, redirect } = vi.hoisted(() => {
  return {
    getSession: vi.fn(),
    redirect: vi.fn((url: string) => {
      throw new Error(`redirect:${url}`);
    }),
  };
});
vi.mock("@/server/auth/session", () => {
  return { getSession };
});
vi.mock("next/navigation", () => {
  return { redirect };
});
// Stand-in that shows which return address the button was given.
vi.mock("@/components/auth/SignInButton", () => {
  return {
    SignInButton: ({ callbackURL }: { callbackURL: string }) => (
      <button type="button">Continue with Google to {callbackURL}</button>
    ),
  };
});

const renderWith = async (params: { callbackURL?: string; error?: string }) => {
  return render(await SignInGate({ searchParams: Promise.resolve(params) }));
};

beforeEach(() => {
  getSession.mockReset();
  getSession.mockResolvedValue(null);
  redirect.mockClear();
});

describe("SignInGate", () => {
  it("gives the button the page to return to", async () => {
    await renderWith({ callbackURL: "/settings" });

    expect(
      screen.getByRole("button", { name: "Continue with Google to /settings" }),
    ).toBeInTheDocument();
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("ignores a return address on another site (open redirect)", async () => {
    await renderWith({ callbackURL: "https://evil.example" });

    expect(
      screen.getByRole("button", { name: "Continue with Google to /" }),
    ).toBeInTheDocument();
  });

  it("explains why the last sign-in failed", async () => {
    await renderWith({ error: "access_denied" });

    expect(screen.getByRole("alert")).toHaveTextContent(
      "Google sign-in was cancelled.",
    );
  });

  it("sends someone already signed in straight on", async () => {
    getSession.mockResolvedValue({ user: {}, session: {} });

    await expect(renderWith({ callbackURL: "/settings" })).rejects.toThrow(
      "redirect:/settings",
    );
  });

  it.each([{}, { error: "email_not_allowed" }])(
    "has no accessibility violations: %j",
    async (params) => {
      const { container } = await renderWith(params);
      expect(await axe(container)).toHaveNoViolations();
    },
  );
});
