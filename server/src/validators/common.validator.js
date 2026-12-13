import { z } from 'zod';

export const MAX_AMOUNT_PAISE = 1_000_000_000; // Rs 1,00,00,000 cap (safe integer)

export const objectIdSchema = z.string().regex(/^[0-9a-fA-F]{24}$/, 'Invalid ID format');

export const groupIdParamSchema = z.object({
  groupId: objectIdSchema,
});

export const expenseParamsSchema = z.object({
  groupId: objectIdSchema,
  expenseId: objectIdSchema,
});

export const paginationQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});

export const monthQuerySchema = z.object({
  month: z
    .string()
    .regex(/^\d{4}-(0[1-9]|1[0-2])$/, 'Month must be in YYYY-MM format')
    .optional(),
});
