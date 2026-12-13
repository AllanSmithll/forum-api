import { z } from 'zod';
import { MAX_PASSWORD_BYTES } from '../password.js';

const fitsBcrypt = (password: string) =>
  Buffer.byteLength(password, 'utf8') <= MAX_PASSWORD_BYTES;

const tooBig = {
  message: `Too big: expected password to have <=${MAX_PASSWORD_BYTES} bytes`,
};

export const passwordSchema = z.string().min(8).refine(fitsBcrypt, tooBig);

export const signinPasswordSchema = z
  .string()
  .min(1)
  .refine(fitsBcrypt, tooBig);
