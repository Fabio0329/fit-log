import { describe, expect, it } from "vitest";
import { signInErrorMessage } from "./errors";

describe("signInErrorMessage", () => {
  it("explains the codes Better Auth sends back", () => {
    expect(signInErrorMessage("email_not_allowed")).toBe(
      "That Google account isn't allowed to use Muscle Memory.",
    );
    expect(signInErrorMessage("access_denied")).toBe(
      "Google sign-in was cancelled.",
    );
  });

  it.each(["something_new", "__proto__", "<script>"])(
    "gives a generic message for an unknown code: %s",
    (code) => {
      expect(signInErrorMessage(code)).toBe(
        "Signing in didn't work. Try again.",
      );
    },
  );

  it.each([undefined, "", ["a", "b"]])(
    "shows nothing without a code: %j",
    (code) => {
      expect(signInErrorMessage(code)).toBeNull();
    },
  );
});
