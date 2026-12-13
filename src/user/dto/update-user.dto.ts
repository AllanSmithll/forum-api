import { z } from 'zod';
import {
  atLeastOneField,
  hasAnyField,
} from '../../common/schemas/update.schema.js';
import { createUserSchema } from './create-user.dto.js';

export const updateUserSchema = createUserSchema
  .partial()
  .refine(hasAnyField, atLeastOneField);

export type UpdateUserDto = z.infer<typeof updateUserSchema>;
