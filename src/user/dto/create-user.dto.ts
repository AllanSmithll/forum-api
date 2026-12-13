import { z } from 'zod';
import { emailSchema } from '../../common/schemas/email.schema.js';
import { textSchema } from '../../common/schemas/text.schema.js';
import { passwordSchema } from './password.dto.js';

export const createUserSchema = z.strictObject({
  email: emailSchema,
  password: passwordSchema,
  name: textSchema(100).nullish(),
});

export type CreateUserDto = z.infer<typeof createUserSchema>;
