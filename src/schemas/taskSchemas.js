import { z } from 'zod';

const PRIORITIES = ['low', 'medium', 'high'];
const SORT_FIELDS = ['createdAt', 'updatedAt', 'title', 'priority', 'completed'];

const nonEmptyText = (label, max) =>
  z
    .string({ required_error: `${label} is required`, invalid_type_error: `${label} must be a string` })
    .trim()
    .min(1, `${label} cannot be empty`)
    .max(max, `${label} must be at most ${max} characters`);

export const taskIdParamSchema = z.object({
  id: z.string().uuid('Task ID must be a valid UUID'),
});

export const createTaskBodySchema = z
  .object({
    title: nonEmptyText('title', 120),
    description: nonEmptyText('description', 1000),
    completed: z.boolean().optional().default(false),
    priority: z.enum(PRIORITIES).optional().default('medium'),
  })
  .strict();

export const updateTaskBodySchema = z
  .object({
    title: nonEmptyText('title', 120),
    description: nonEmptyText('description', 1000),
    completed: z.boolean().optional(),
    priority: z.enum(PRIORITIES).optional(),
  })
  .strict();

export const listTasksQuerySchema = z
  .object({
    completed: z
      .enum(['true', 'false'])
      .transform((v) => v === 'true')
      .optional(),
    priority: z
      .string()
      .transform((val) =>
        val
          .split(',')
          .map((item) => item.trim().toLowerCase())
          .filter(Boolean),
      )
      .refine((items) => items.length > 0 && items.every((p) => PRIORITIES.includes(p)), {
        message: `priority must contain only: ${PRIORITIES.join(', ')}`,
      })
      .optional(),
    search: z.string().trim().min(1).max(100).optional(),
    sortBy: z.enum(SORT_FIELDS).optional().default('createdAt'),
    order: z.enum(['asc', 'desc']).optional().default('desc'),
    page: z
      .string()
      .regex(/^\d+$/, 'page must be a positive integer')
      .transform(Number)
      .refine((n) => n >= 1, 'page must be at least 1')
      .default('1'),
    limit: z
      .string()
      .regex(/^\d+$/, 'limit must be a positive integer')
      .transform(Number)
      .refine((n) => n >= 1 && n <= 100, 'limit must be between 1 and 100')
      .default('10'),
  })
  .strict();
