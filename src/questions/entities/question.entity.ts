import type { Models } from '../../prisma/contract.d.js';

export const QUESTION_FIELDS = [
  'id',
  'title',
  'body',
  'userId',
  'createdAt',
  'updatedAt',
] as const;

export type Question = Pick<Models.Questions, (typeof QUESTION_FIELDS)[number]>;
