const firebaseMessages = {
  'auth/invalid-credential': 'The email or password was not accepted. Check both fields or reset your password.',
  'auth/wrong-password': 'The password was not accepted. Try again or reset it.',
  'auth/user-mismatch': 'That password belongs to a different account. Sign in with the correct account and try again.',
  'auth/user-not-found': 'No account was found for that email. Create an account or check the address.',
  'auth/invalid-email': 'Enter a valid email address.',
  'auth/email-already-in-use': 'That email already has an account. Sign in or reset your password.',
  'auth/operation-not-allowed': 'This sign-in method is not enabled for Little Lilac. Contact the site owner.',
  'auth/unauthorized-domain': 'This site address is not allowed for sign-in. Contact the site owner.',
  'auth/invalid-action-code': 'That one-time email link has expired or was already used. Request a new link.',
  'auth/expired-action-code': 'That one-time email link has expired. Request a new link.',
  'auth/weak-password': 'Firebase rejected that password as too weak. Try a longer password with varied characters.',
  'auth/requires-recent-login': 'For your security, log out and sign in again, then retry this action promptly.',
  'auth/too-many-requests': 'Firebase has temporarily blocked further attempts. Wait a while, then try again or reset your password.',
  'auth/quota-exceeded': 'Firebase has reached its email sending limit for now. Try Google sign-in or wait for the daily limit to reset.',
  'auth/internal-error': 'Firebase could not complete this sign-in request (auth/internal-error). Try the other sign-in method. If it repeats, contact the site owner with this code.',
  'auth/invalid-continue-uri': 'The verification return address is invalid. Contact the site owner.',
  'auth/unauthorized-continue-uri': 'The verification return address is not authorized. Contact the site owner.',
  'auth/missing-continue-uri': 'The verification return address is missing. Contact the site owner.',
  'auth/network-request-failed': 'The sign-in request could not reach Firebase. Check your connection and try again.',
  'auth/invalid-api-key': 'Little Lilac’s sign-in configuration is invalid. Contact the site owner.',
  'auth/app-not-authorized': 'This site is not authorized to use Little Lilac sign-in. Contact the site owner.',
  'auth/popup-blocked': 'Your browser blocked the Google sign-in window. Allow popups for Little Lilac and try again.',
  'auth/popup-closed-by-user': 'Google sign-in was closed before it finished. Try again when you are ready.',
  'auth/account-exists-with-different-credential': 'An account already exists with this email. Sign in with your password first.',
  'permission-denied': 'Your account cannot access this data. Check that your email is verified and sign in again.',
  'unavailable': 'The service is temporarily unavailable. Check your connection and try again.',
  'resource-exhausted': 'The service has reached a limit. Try again later.',
  'deadline-exceeded': 'The request took too long. Check your connection and retry.',
};

export function describeError(error) {
  const code = String(error?.code || '');
  if (firebaseMessages[code]) return firebaseMessages[code];
  const message = String(error?.message || '');
  if (/^Firebase:/i.test(message) || /^(auth|firestore)\//.test(code)) {
    return `The service rejected this request${/^[a-z]+\/[a-z-]+$/.test(code) ? ` (${code})` : ''}. Try again. If it continues, share this code with the site owner.`;
  }
  if (error instanceof TypeError && /fetch|network|load/i.test(message)) {
    return 'The request could not reach the service. Check your connection and try again.';
  }
  return message || 'Something went wrong. Try again. If it continues, contact the site owner.';
}
