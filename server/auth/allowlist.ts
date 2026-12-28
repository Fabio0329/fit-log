// Who may use the app: only the Google accounts listed in ALLOWED_EMAILS.
import "server-only";

// Better Auth's `user.validateUserInfo` gate. It runs before an account is
// created, before one is linked, and on every Google sign-in, with the email
// Google just reported, so removing an address from the list locks it out
// at its next sign-in. Returning `{ error }` refuses: the browser comes back
// to /sign-in?error=email_not_allowed. If this function throws, Better Auth
// refuses too (it fails closed).
export const allowOnlyEmails = (allowedEmails: readonly string[]) => {
  const allowed = new Set(
    allowedEmails.map((email) => {
      return email.trim().toLowerCase();
    }),
  );

  return ({ user }: { user: { email?: unknown; emailVerified?: unknown } }) => {
    const email =
      typeof user.email === "string" ? user.email.trim().toLowerCase() : "";

    // Only an address Google has verified counts as proof of who this is.
    if (user.emailVerified !== true || !allowed.has(email)) {
      return {
        error: "email_not_allowed",
        errorDescription: "This Google account isn't allowed.",
      };
    }
    return undefined;
  };
};
