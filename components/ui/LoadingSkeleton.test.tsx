import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { axe } from "@/test/vitest/axe";
import { LoadingSkeleton } from "./LoadingSkeleton";

describe("LoadingSkeleton", () => {
  it("tells screen readers what's loading, and hides the shape from them", () => {
    const { container } = render(
      <LoadingSkeleton label="Loading account" width="5rem" />,
    );

    expect(screen.getByRole("status")).toHaveTextContent("Loading account");
    expect(
      container
        .querySelector(".react-loading-skeleton")
        ?.closest("[aria-hidden='true']"),
    ).not.toBeNull();
  });

  it("has no accessibility violations", async () => {
    const { container } = render(<LoadingSkeleton label="Loading" />);
    expect(await axe(container)).toHaveNoViolations();
  });
});
