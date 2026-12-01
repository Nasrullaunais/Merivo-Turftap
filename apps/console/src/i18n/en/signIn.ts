export default {
  title: "Sign in",
  testOnly: "Test sign-in. It works only while the API runs with AUTH_PROVIDER=fake.",
  phoneLabel: "Phone number",
  phoneInvalid: "Enter a phone number like 077 123 4567",
  phoneReady: "A whole phone number",
  submit: "Sign in",
  /** People who signed in on this device before, each one press away. */
  knownLabel: "Signed in here before",
  signInAs: (who: string) => `Sign in as ${who}`,
  forget: "Forget on this device",
  forgetWho: (who: string) => `Forget ${who} on this device`,
  anotherNumber: "Another number",
  backToKnown: "Back",
  problem: {
    refused: "The API refused this test sign-in.",
    unreachable: "Can't reach TurfTap. Try again in a moment.",
  },
};
