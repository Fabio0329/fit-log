import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { axe } from "@/test/vitest/axe";
import { SignInGateSkeleton } from "./SignInGateSkeleton";

describe("SignInGateSkeleton", () => {
  it("says sign-in is loading", () => {
    render(<SignInGateSkeleton />);
    expect(screen.getByRole("status")).toHaveTextContent("Loading sign-in");
  });

  it("has no accessibility violations", async () => {
    const { container } = render(<SignInGateSkeleton />);
    expect(await axe(container)).toHaveNoViolations();
  });
});
