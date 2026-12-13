import type { User } from './user.entity.js';

export type Author = Pick<User, 'id' | 'name'>;
