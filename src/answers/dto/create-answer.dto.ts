import { z } from 'zod';

export const createAnswerSchema = z.object({
  body: z.string().trim().min(1).max(10_000),
});

export type CreateAnswerDto = z.infer<typeof createAnswerSchema>;
