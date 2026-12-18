export async function changeAccountPassword(sdk, auth, currentPassword, newPassword, confirmPassword) {
  const user = auth?.currentUser;
  if (!user?.email) throw new Error('Sign in to change your password.');
  if (!currentPassword) throw new Error('Enter your current password.');
  if (newPassword.length < 8) throw new Error('Use at least 8 characters for the new password.');
  if (newPassword !== confirmPassword) throw new Error('The new passwords do not match.');
  if (newPassword === currentPassword) throw new Error('Choose a new password that differs from your current one.');
  const credential = sdk.EmailAuthProvider.credential(user.email, currentPassword);
  await sdk.reauthenticateWithCredential(user, credential);
  await sdk.updatePassword(user, newPassword);
}
