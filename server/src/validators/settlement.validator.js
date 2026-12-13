import { z } from 'zod';
import { MAX_AMOUNT_PAISE, objectIdSchema } from './common.validator.js';

export const createSettlementSchema = z
  .object({
    from: objectIdSchema,
    to: objectIdSchema,
    amount: z
      .number({ required_error: 'Settlement amount in paise is required' })
      .int('Settlement amount must be an integer in paise')
      .min(1, 'Settlement amount must be at least 1 paise')
      .max(MAX_AMOUNT_PAISE, 'Settlement amount cannot exceed ₹1,00,00,000'),
    date: z.coerce.date().optional(),
    note: z.string().trim().max(200, 'Note cannot exceed 200 characters').optional().default(''),
  })
  .refine((data) => data.from !== data.to, {
    message: 'Cannot record a settlement with yourself',
    path: ['to'],
  });
