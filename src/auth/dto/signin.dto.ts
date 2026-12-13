import { z } from 'zod';

export const signinSchema = z.object({
  email: z.email(),
  password: z.string().min(1),
});

export type SigninDto = z.infer<typeof signinSchema>;
