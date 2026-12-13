import { hashPassword, verifyPassword } from './password.js';

describe('password', () => {
  it('produces a bcrypt hash', async () => {
    expect(await hashPassword('secret123')).toMatch(/^\$2[aby]\$12\$/);
  });

  it('verifies the right password and rejects a wrong one', async () => {
    const stored = await hashPassword('secret123');

    await expect(verifyPassword('secret123', stored)).resolves.toBe(true);
    await expect(verifyPassword('wrong', stored)).resolves.toBe(false);
  });

  it('salts each hash', async () => {
    expect(await hashPassword('same')).not.toBe(await hashPassword('same'));
  });

  it('rejects a malformed stored value', async () => {
    await expect(verifyPassword('x', 'not-a-hash')).resolves.toBe(false);
  });
});
