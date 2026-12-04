export const PASSWORD_POLICY_MESSAGE =
  'Use at least 8 characters with uppercase and lowercase letters, a number, and one of @$!%*?&.'

export function meetsPasswordPolicy(password: string): boolean {
  return /^(?=.*[a-z])(?=.*[A-Z])(?=.*[0-9])(?=.*[@$!%*?&])[A-Za-z0-9@$!%*?&]{8,}$/.test(
    password,
  )
}
