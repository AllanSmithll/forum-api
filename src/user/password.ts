import bcrypt from 'bcrypt';

const SALT_ROUNDS = 12;

export const MAX_PASSWORD_BYTES = 72;

export const DUMMY_PASSWORD_HASH =
  '$2b$12$OEtJeq5Y9JnyRkfx3pRMbO3Z.0QLJ.eTXfDZDNBqYUu4yHUOykBpS';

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
