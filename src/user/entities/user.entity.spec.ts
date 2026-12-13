import { USER_FIELDS, type User } from './user.entity.js';

describe('User entity', () => {
  it('never exposes the password', () => {
    expect(USER_FIELDS).not.toContain('password');
    expectTypeOf<User>().not.toHaveProperty('password');
  });

  it('has the public fields', () => {
    expectTypeOf<User>().toHaveProperty('id').toEqualTypeOf<number>();
    expectTypeOf<User>().toHaveProperty('email').toEqualTypeOf<string>();
    expectTypeOf<User>().toHaveProperty('name').toEqualTypeOf<string | null>();
  });
});
