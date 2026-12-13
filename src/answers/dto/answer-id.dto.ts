import { z } from 'zod';

export const answerIdSchema = z.coerce.number().int().positive();
