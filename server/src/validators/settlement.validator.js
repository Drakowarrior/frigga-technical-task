import { z } from 'zod';
import { objectIdSchema } from './common.validator.js';

export const createSettlementSchema = z
  .object({
    from: objectIdSchema,
    to: objectIdSchema,
    amount: z
      .number({ required_error: 'Settlement amount in paise is required' })
      .int('Settlement amount must be an integer in paise')
      .min(1, 'Settlement amount must be at least 1 paise'),
    date: z.coerce.date().optional(),
    note: z.string().trim().max(200, 'Note cannot exceed 200 characters').optional().default(''),
  })
  .refine((data) => data.from !== data.to, {
    message: 'Cannot record a settlement with yourself',
    path: ['to'],
  });
