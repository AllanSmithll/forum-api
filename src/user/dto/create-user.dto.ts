import { z } from 'zod';
import { MAX_PASSWORD_BYTES } from '../password.js';
import { emailSchema } from './email.dto.js';

export const passwordSchema = z
  .string()
  .min(8)
  .refine((p) => Buffer.byteLength(p, 'utf8') <= MAX_PASSWORD_BYTES, {
    message: `Too big: expected password to have <=${MAX_PASSWORD_BYTES} bytes`,
  });

export const createUserSchema = z.object({
  email: emailSchema,
  password: passwordSchema,
  name: z.string().trim().min(1).max(100).nullish(),
});

export type CreateUserDto = z.infer<typeof createUserSchema>;
