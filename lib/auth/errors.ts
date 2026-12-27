// Better Auth sends a failed Google sign-in back to /sign-in?error=<code>.
// This turns the code into a sentence for the page; the wording is ours.
// Anyone can edit the URL, so an unknown code gets a generic message
// rather than being shown as is.
const messages = new Map([
  // The Google account has no Fit Log account, and new ones aren't allowed.
  ["signup_disabled", "There's no Fit Log account for that Google account."],
  // Cancelled on Google's consent screen.
  ["access_denied", "Google sign-in was cancelled."],
]);

export const signInErrorMessage = (code: unknown) => {
  if (typeof code !== "string" || code === "") {
    return null;
  }
  return messages.get(code) ?? "Signing in didn't work. Try again.";
};
