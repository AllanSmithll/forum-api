import { z } from 'zod';
import { textSchema } from '../../common/schemas/text.schema.js';

export const createQuestionSchema = z.strictObject({
  title: textSchema(200),
  body: textSchema(10_000),
});

export type CreateQuestionDto = z.infer<typeof createQuestionSchema>;
