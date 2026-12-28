import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { axe } from "@/test/vitest/axe";
import { AccountSummary } from "./AccountSummary";

const { requireSession } = vi.hoisted(() => {
  return {
    requireSession: vi.fn(async () => {
      return { user: { name: "Fabio", email: "me@example.test" }, session: {} };
    }),
  };
});
vi.mock("@/server/auth/session", () => {
  return { requireSession };
});

describe("AccountSummary", () => {
  it("checks the session for /settings and shows the account", async () => {
    render(await AccountSummary({}));

    expect(requireSession).toHaveBeenCalledWith("/settings");
    expect(screen.getByText("Fabio")).toBeInTheDocument();
    expect(screen.getByText("me@example.test")).toBeInTheDocument();
  });

  it("has no accessibility violations", async () => {
    const { container } = render(await AccountSummary({}));
    expect(await axe(container)).toHaveNoViolations();
  });
});
