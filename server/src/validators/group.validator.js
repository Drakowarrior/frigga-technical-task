import { z } from 'zod';

export const createGroupSchema = z.object({
  name: z
    .string({ required_error: 'Group name is required' })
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
    .string({ required_error: 'Invite code is required' })
    .trim()
    .toUpperCase()
    .min(6, 'Invite code must be at least 6 characters')
    .max(12, 'Invite code cannot exceed 12 characters'),
});
