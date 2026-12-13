import { z } from 'zod';
import { emailSchema } from '../../common/schemas/email.schema.js';
import { signinPasswordSchema } from '../../user/dto/password.dto.js';

export const signinSchema = z.strictObject({
  email: emailSchema,
  password: signinPasswordSchema,
});

export type SigninDto = z.infer<typeof signinSchema>;
