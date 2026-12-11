import express, { Router } from 'express';
import * as assistantController from '../controllers/assistant.controller.js';
import { assistantRateLimiter } from '../middleware/rateLimiter.js';
import { validate } from '../middleware/validate.js';
import { groupIdParamSchema } from '../validators/common.validator.js';
import { chatBodySchema, parseExpenseBodySchema } from '../validators/assistant.validator.js';

const router = Router({ mergeParams: true });

router.use(assistantRateLimiter);
router.use(express.json({ limit: '16kb' }));

router.post(
  '/chat',
  validate(groupIdParamSchema, 'params'),
  validate(chatBodySchema),
  assistantController.chat
);

router.post(
  '/parse-expense',
  validate(groupIdParamSchema, 'params'),
  validate(parseExpenseBodySchema),
  assistantController.parseExpense
);

export default router;
