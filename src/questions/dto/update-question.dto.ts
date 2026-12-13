import { z } from 'zod';
import { createQuestionSchema } from './create-question.dto.js';

export const updateQuestionSchema = createQuestionSchema.partial();

export type UpdateQuestionDto = z.infer<typeof updateQuestionSchema>;
