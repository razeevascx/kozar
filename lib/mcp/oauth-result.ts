export const callbackErrors = {
  browser:
    "Start authorization again in this browser and finish it in the same tab.",
  denied: "Access was declined. Authorize again when you’re ready.",
  provider:
    "The provider returned an authorization error. Check your account and app permissions.",
  session:
    "Kozar couldn’t verify your session. Sign in again in this browser, then authorize.",
  invalid:
    "The provider returned an incomplete authorization response. Start again from Connections.",
  connection:
    "OAuth connection not found. Check that you’re signed in to the same Kozar account.",
  issuer:
    "The authorization server didn’t match the expected provider. Kozar stopped the connection.",
  missing_issuer:
    "The provider didn’t return its required issuer ID. Kozar stopped the connection.",
  expired:
    "This authorization request expired or was already used. Open a new one from Connections.",
  exchange:
    "Kozar couldn’t exchange the authorization code. Start a fresh authorization from Connections.",
  test_failed:
    "Authorized, but the connection test failed. Review the server and try again.",
  error: "Kozar couldn’t finish authorization. Try again from Connections.",
};

export class CallbackError extends Error {
  constructor(readonly reason: keyof typeof callbackErrors) {
    super(callbackErrors[reason]);
  }
}
