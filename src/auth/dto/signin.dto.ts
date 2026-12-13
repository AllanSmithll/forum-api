import { z } from 'zod';
import { emailSchema } from '../../user/dto/email.dto.js';

export const signinSchema = z.object({
  email: emailSchema,
  password: z.string().min(1),
});

export type SigninDto = z.infer<typeof signinSchema>;
