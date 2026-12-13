import type { Models } from '../../prisma/contract.d.js';

export const USER_FIELDS = [
  'id',
  'email',
  'name',
  'createdAt',
  'updatedAt',
] as const;

export type User = Pick<Models.User, (typeof USER_FIELDS)[number]>;
