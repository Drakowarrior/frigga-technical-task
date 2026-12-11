import { z } from 'zod';

export const EXPENSE_CATEGORIES = [
  'Rent',
  'Groceries',
  'Wifi',
  'Chai & Snacks',
  'Utilities',
  'Travel',
  'Dining Out',
  'Other',
];

export const createGroupSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, 'Group name must be at least 2 characters')
    .max(80, 'Group name cannot exceed 80 characters'),
  description: z
    .string()
    .trim()
    .max(240, 'Description cannot exceed 240 characters')
    .optional()
    .default(''),
});

export const joinGroupSchema = z.object({
  inviteCode: z
    .string()
    .trim()
    .toUpperCase()
    .min(6, 'Invite code must be at least 6 characters')
    .max(12, 'Invite code cannot exceed 12 characters'),
});
