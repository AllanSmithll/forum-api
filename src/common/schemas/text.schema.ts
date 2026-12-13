import { z } from 'zod';

export const textSchema = (max: number) => z.string().trim().min(1).max(max);
