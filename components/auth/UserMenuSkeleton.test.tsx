import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { axe } from "@/test/vitest/axe";
import { UserMenuSkeleton } from "./UserMenuSkeleton";

describe("UserMenuSkeleton", () => {
  it("says the account area is loading", () => {
    render(<UserMenuSkeleton />);
    expect(screen.getByRole("status")).toHaveTextContent("Loading account");
  });

  it("has no accessibility violations", async () => {
    const { container } = render(<UserMenuSkeleton />);
    expect(await axe(container)).toHaveNoViolations();
  });
});
