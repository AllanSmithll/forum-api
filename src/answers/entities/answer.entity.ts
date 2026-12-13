import type { Models } from '../../prisma/contract.d.js';
import type { Author } from '../../user/entities/author.entity.js';

export const ANSWER_FIELDS = [
  'id',
  'body',
  'questionId',
  'userId',
  'createdAt',
  'updatedAt',
] as const;

export type Answer = Pick<Models.Answers, (typeof ANSWER_FIELDS)[number]>;

export type AnswerWithAuthor = Answer & { author: Author };
