import { z } from 'zod';

export const questionIdSchema = z.coerce.number().int().positive();
