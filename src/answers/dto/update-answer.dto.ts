import { z } from 'zod';
import {
  atLeastOneField,
  hasAnyField,
} from '../../common/schemas/update.schema.js';
import { createAnswerSchema } from './create-answer.dto.js';

export const updateAnswerSchema = createAnswerSchema
  .partial()
  .refine(hasAnyField, atLeastOneField);

export type UpdateAnswerDto = z.infer<typeof updateAnswerSchema>;
