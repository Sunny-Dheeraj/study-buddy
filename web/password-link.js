// Email-link users have no password credential yet. With email enumeration
// protection enabled, Identity Platform requires accounts:signUp with the
// verified user's ID token to add one (rather than setAccountInfo).
export async function addPasswordToVerifiedUser(user, apiKey, password, request = fetch) {
  if (!user?.email || !user.emailVerified || !user.uid) throw new Error('Verify your email again before setting a password.');
  if (!apiKey) throw new Error('Little Lilac sign-in is not configured. Contact the site owner.');
  const idToken = await user.getIdToken();
  const response = await request(`https://identitytoolkit.googleapis.com/v1/accounts:signUp?key=${encodeURIComponent(apiKey)}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ idToken, email: user.email, password, returnSecureToken: true }),
  });
  const result = await response.json();
  if (!response.ok) {
    const code = String(result?.error?.message || 'UNKNOWN').split(' : ')[0];
    const messages = {
      EMAIL_EXISTS: 'This account already has a password. Sign in with it or use Forgot password.',
      WEAK_PASSWORD: 'Firebase rejected that password as too weak. Try a longer password with varied characters.',
      OPERATION_NOT_ALLOWED: 'Password sign-in is disabled for Little Lilac. Contact the site owner.',
      INVALID_ID_TOKEN: 'Your verified session expired. Request a new one-time email link.',
      TOKEN_EXPIRED: 'Your verified session expired. Request a new one-time email link.',
      TOO_MANY_ATTEMPTS_TRY_LATER: 'Firebase has temporarily blocked further attempts. Wait a while, then try again.',
    };
    throw new Error(messages[code] || `Firebase could not save the password (${code}). Try again or use Forgot password.`);
  }
  if (result.localId !== user.uid) throw new Error('Firebase returned a different account. Stop and contact the site owner.');
  return result;
}
