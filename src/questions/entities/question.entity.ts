import type { AnswerWithAuthor } from '../../answers/entities/answer.entity.js';
import type { Models } from '../../prisma/contract.d.js';
import type { Author } from '../../user/entities/author.entity.js';

export const QUESTION_FIELDS = [
  'id',
  'title',
  'body',
  'userId',
  'createdAt',
  'updatedAt',
] as const;

export type Question = Pick<Models.Questions, (typeof QUESTION_FIELDS)[number]>;

export type QuestionWithAuthor = Question & { author: Author };

export type QuestionDetails = QuestionWithAuthor & {
  answers: AnswerWithAuthor[];
};
