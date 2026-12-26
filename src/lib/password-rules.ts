export const PASSWORD_MIN = 10;

/** Why a new password is refused, or null when it is fine. Used by the form and by the server. */
export function passwordProblem(next: string, current: string): string | null {
  if (next.length < PASSWORD_MIN) return `Use at least ${PASSWORD_MIN} characters.`;
  // bcrypt ignores everything after 72 bytes
  if (new TextEncoder().encode(next).length > 72) return 'Use a shorter password, at most 72 characters.';
  if (/vezapp|admin|password/i.test(next)) return 'Leave out "vezapp", "admin" and "password". They are easy to guess.';
  if (new Set(next).size < 5) return 'Use more different characters.';
  if (next === current) return 'Choose a password that is different from the current one.';
  return null;
}
