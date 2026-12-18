import { z } from 'zod';
import { EXPENSE_CATEGORIES, SPLIT_TYPES } from '../models/Expense.js';
import { MAX_AMOUNT_PAISE, objectIdSchema } from './common.validator.js';

const splitInputSchema = z.object({
  user: objectIdSchema,
  amount: z.number().int().min(0).max(MAX_AMOUNT_PAISE).optional(),
  percentage: z.number().min(0).max(100).optional(),
});

const duplicateFreeIds = (getId, getPath) => (items, context) => {
  const seen = new Set();
  items.forEach((item, index) => {
    const id = getId(item).toLowerCase();
    if (seen.has(id)) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'Duplicate participants are not allowed in a split',
        path: getPath(index),
      });
    }
    seen.add(id);
  });
};

const participantsSchema = z.array(objectIdSchema).superRefine(
  duplicateFreeIds(
    (user) => user,
    (index) => [index]
  )
);
const splitsSchema = z.array(splitInputSchema).superRefine(
  duplicateFreeIds(
    (split) => split.user,
    (index) => [index, 'user']
  )
);

export const createExpenseSchema = z.object({
  title: z
    .string({ required_error: 'Title is required' })
    .trim()
    .min(1, 'Title cannot be empty')
    .max(120, 'Title cannot exceed 120 characters'),
  amount: z
    .number({ required_error: 'Amount in paise is required' })
    .int('Amount must be an integer in paise')
    .min(1, 'Amount must be at least 1 paise')
    .max(MAX_AMOUNT_PAISE, 'Amount cannot exceed ₹1,00,00,000'),
  paidBy: objectIdSchema,
  category: z.enum(EXPENSE_CATEGORIES).default('Other'),
  date: z.coerce.date().optional(),
  note: z.string().trim().max(300, 'Note cannot exceed 300 characters').optional().default(''),
  splitType: z.enum(SPLIT_TYPES).default('equal'),
  participants: participantsSchema.optional(),
  splits: splitsSchema.optional(),
});

export const updateExpenseSchema = z
  .object({
    title: z
      .string()
      .trim()
      .min(1, 'Title cannot be empty')
      .max(120, 'Title cannot exceed 120 characters')
      .optional(),
    amount: z
      .number()
      .int('Amount must be an integer in paise')
      .min(1, 'Amount must be at least 1 paise')
      .max(MAX_AMOUNT_PAISE, 'Amount cannot exceed ₹1,00,00,000')
      .optional(),
    paidBy: objectIdSchema.optional(),
    category: z.enum(EXPENSE_CATEGORIES).optional(),
    date: z.coerce.date().optional(),
    note: z.string().trim().max(300, 'Note cannot exceed 300 characters').optional(),
    splitType: z.enum(SPLIT_TYPES).optional(),
    participants: participantsSchema.optional(),
    splits: splitsSchema.optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: 'At least one field must be provided for update',
  });

export const expenseListQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(50),
  category: z.enum(EXPENSE_CATEGORIES).optional(),
});
