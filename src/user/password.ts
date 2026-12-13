import bcrypt from 'bcrypt';

const SALT_ROUNDS = 12;

/** bcrypt only uses the first 72 bytes of a password; longer ones must be rejected, not truncated. */
export const MAX_PASSWORD_BYTES = 72;

export function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, SALT_ROUNDS);
}

export async function verifyPassword(
  password: string,
  stored: string,
): Promise<boolean> {
  try {
    return await bcrypt.compare(password, stored);
  } catch {
    return false;
  }
}
