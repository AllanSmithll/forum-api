import { z } from 'zod';
import {
  atLeastOneField,
  hasAnyField,
} from '../../common/schemas/update.schema.js';
import { createQuestionSchema } from './create-question.dto.js';

export const updateQuestionSchema = createQuestionSchema
  .partial()
  .refine(hasAnyField, atLeastOneField);

export type UpdateQuestionDto = z.infer<typeof updateQuestionSchema>;
