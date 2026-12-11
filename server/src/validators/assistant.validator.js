import { z } from 'zod';

const historyItemSchema = z.object({
  role: z.enum(['user', 'assistant']),
  content: z
    .string({ required_error: 'History message content is required' })
    .trim()
    .min(1, 'History message cannot be empty')
    .max(1000, 'History message cannot exceed 1000 characters'),
});

export const chatBodySchema = z.object({
  message: z
    .string({ required_error: 'Message is required' })
    .trim()
    .min(1, 'Message cannot be empty')
    .max(500, 'Message cannot exceed 500 characters'),
  history: z
    .array(historyItemSchema)
    .max(10, 'Conversation history cannot exceed 10 messages')
    .optional()
    .default([]),
});

export const parseExpenseBodySchema = z.object({
  text: z
    .string({ required_error: 'Expense text is required' })
    .trim()
    .min(1, 'Expense text cannot be empty')
    .max(500, 'Expense text cannot exceed 500 characters'),
});
