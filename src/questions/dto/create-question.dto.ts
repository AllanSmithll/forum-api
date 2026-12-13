import { z } from 'zod';

export const createQuestionSchema = z.object({
  title: z.string().trim().min(1).max(200),
  body: z.string().trim().min(1).max(10_000),
});

export type CreateQuestionDto = z.infer<typeof createQuestionSchema>;
