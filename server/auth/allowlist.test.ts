import { describe, expect, it, vi } from "vitest";
import { allowOnlyEmails } from "./allowlist";

vi.mock("server-only", () => {
  return {};
});

const gate = allowOnlyEmails(["Me@Example.test", " partner@example.test "]);
const refused = {
  error: "email_not_allowed",
  errorDescription: "This Google account isn't allowed.",
};

describe("allowOnlyEmails", () => {
  it.each(["me@example.test", "ME@EXAMPLE.TEST", "partner@example.test"])(
    "lets in a verified, listed address, ignoring case and spaces: %s",
    (email) => {
      expect(gate({ user: { email, emailVerified: true } })).toBeUndefined();
    },
  );

  it("refuses an address that isn't listed", () => {
    expect(
      gate({ user: { email: "stranger@example.test", emailVerified: true } }),
    ).toEqual(refused);
  });

  it.each([false, undefined, "true"])(
    "refuses a listed address Google hasn't verified (emailVerified: %j)",
    (emailVerified) => {
      expect(
        gate({ user: { email: "me@example.test", emailVerified } }),
      ).toEqual(refused);
    },
  );

  it.each([undefined, null, 42, ""])(
    "refuses when there's no usable email: %j",
    (email) => {
      expect(gate({ user: { email, emailVerified: true } })).toEqual(refused);
    },
  );
});
