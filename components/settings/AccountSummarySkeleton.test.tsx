import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { axe } from "@/test/vitest/axe";
import { AccountSummarySkeleton } from "./AccountSummarySkeleton";

describe("AccountSummarySkeleton", () => {
  it("says the account details are loading, once", () => {
    const { container } = render(<AccountSummarySkeleton />);

    expect(screen.getByRole("status")).toHaveTextContent(
      "Loading account details",
    );
    // Two placeholder lines: name and email.
    expect(container.querySelectorAll(".react-loading-skeleton")).toHaveLength(
      2,
    );
  });

  it("has no accessibility violations", async () => {
    const { container } = render(<AccountSummarySkeleton />);
    expect(await axe(container)).toHaveNoViolations();
  });
});
