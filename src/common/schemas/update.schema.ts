import { z } from 'zod';

export const hasAnyField = (value: Record<string, unknown>) =>
  Object.values(value).some((field) => field !== undefined);

export const atLeastOneField = {
  message: 'Expected at least one field to update',
  path: [],
} satisfies z.core.$ZodCustomParams;
