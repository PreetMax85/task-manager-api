import { z } from 'zod';

export const registerBodySchema = z
  .object({
    name: z.string().trim().min(2, 'name must be at least 2 characters').max(80),
    email: z.string().trim().email('email must be a valid email address').max(120),
    password: z.string().min(8, 'password must be at least 8 characters').max(128),
  })
  .strict();

export const loginBodySchema = z
  .object({
    email: z.string().trim().email('email must be a valid email address'),
    password: z.string().min(1, 'password is required'),
  })
  .strict();
