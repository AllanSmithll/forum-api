import { z } from 'zod';
import { createAnswerSchema } from './create-answer.dto.js';

export const updateAnswerSchema = createAnswerSchema.partial();

export type UpdateAnswerDto = z.infer<typeof updateAnswerSchema>;
