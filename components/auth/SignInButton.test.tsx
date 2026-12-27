import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { axe } from "@/test/vitest/axe";
import { SignInButton } from "./SignInButton";

const { signInSocial } = vi.hoisted(() => {
  return { signInSocial: vi.fn() };
});
vi.mock("@/lib/auth/client", () => {
  return { authClient: { signIn: { social: signInSocial } } };
});

describe("SignInButton", () => {
  it("starts Google sign-in, returning to the page that asked", async () => {
    const user = userEvent.setup();
    render(<SignInButton callbackURL="/settings" />);

    await user.click(
      screen.getByRole("button", { name: "Continue with Google" }),
    );

    expect(signInSocial).toHaveBeenCalledWith({
      provider: "google",
      callbackURL: "/settings",
      errorCallbackURL: "/sign-in",
    });
  });

  it("has no accessibility violations", async () => {
    const { container } = render(<SignInButton callbackURL="/" />);
    expect(await axe(container)).toHaveNoViolations();
  });
});
