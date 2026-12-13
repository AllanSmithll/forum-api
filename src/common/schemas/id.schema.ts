import { z } from 'zod';

export const idSchema = z
  .string()
  .regex(/^[1-9][0-9]*$/, { message: 'Invalid id: expected a positive integer' })
  .transform(Number)
  .pipe(z.number().max(Number.MAX_SAFE_INTEGER, { message: 'Invalid id: too big' }));
