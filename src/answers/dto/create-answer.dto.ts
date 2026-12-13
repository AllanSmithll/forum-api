import { z } from 'zod';
import { textSchema } from '../../common/schemas/text.schema.js';

export const createAnswerSchema = z.strictObject({
  body: textSchema(10_000),
});

export type CreateAnswerDto = z.infer<typeof createAnswerSchema>;
