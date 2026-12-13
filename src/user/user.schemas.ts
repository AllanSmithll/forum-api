import { z } from 'zod';
import { MAX_PASSWORD_BYTES } from './password.js';

export const userIdSchema = z.coerce.number().int().positive();

const passwordSchema = z
  .string()
  .min(8)
  .refine((p) => Buffer.byteLength(p, 'utf8') <= MAX_PASSWORD_BYTES, {
    message: `Too big: expected password to have <=${MAX_PASSWORD_BYTES} bytes`,
  });

export const createUserSchema = z.object({
  email: z.email(),
  password: passwordSchema,
  name: z.string().trim().min(1).max(100).nullish(),
});

export const updateUserSchema = createUserSchema.partial();

export type CreateUserDto = z.infer<typeof createUserSchema>;
export type UpdateUserDto = z.infer<typeof updateUserSchema>;
