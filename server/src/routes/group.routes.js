import { Router } from 'express';
import { create, getOne, join, listMine } from '../controllers/group.controller.js';
import * as expenseController from '../controllers/expense.controller.js';
import * as settlementController from '../controllers/settlement.controller.js';
import * as analyticsController from '../controllers/groupAnalytics.controller.js';
import assistantRoutes from './assistant.routes.js';
import { requireAuth } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { createGroupSchema, joinGroupSchema } from '../validators/group.validator.js';
import {
  expenseParamsSchema,
  groupIdParamSchema,
  monthQuerySchema,
  paginationQuerySchema,
} from '../validators/common.validator.js';
import {
  createExpenseSchema,
  expenseListQuerySchema,
  updateExpenseSchema,
} from '../validators/expense.validator.js';
import { createSettlementSchema } from '../validators/settlement.validator.js';

const router = Router();

router.use(requireAuth);

// Group management
router.post('/', validate(createGroupSchema), create);
router.post('/join', validate(joinGroupSchema), join);
router.get('/', listMine);
router.get('/:groupId', validate(groupIdParamSchema, 'params'), getOne);

// Expenses
router.post(
  '/:groupId/expenses',
  validate(groupIdParamSchema, 'params'),
  validate(createExpenseSchema),
  expenseController.create
);
router.get(
  '/:groupId/expenses',
  validate(groupIdParamSchema, 'params'),
  validate(expenseListQuerySchema, 'query'),
  expenseController.list
);
router.patch(
  '/:groupId/expenses/:expenseId',
  validate(expenseParamsSchema, 'params'),
  validate(updateExpenseSchema),
  expenseController.update
);
router.delete(
  '/:groupId/expenses/:expenseId',
  validate(expenseParamsSchema, 'params'),
  expenseController.remove
);

// Settlements
router.post(
  '/:groupId/settlements',
  validate(groupIdParamSchema, 'params'),
  validate(createSettlementSchema),
  settlementController.create
);
router.get(
  '/:groupId/settlements',
  validate(groupIdParamSchema, 'params'),
  validate(paginationQuerySchema, 'query'),
  settlementController.list
);

// Balances, Monthly Summary & Activity Feed
router.get(
  '/:groupId/balances',
  validate(groupIdParamSchema, 'params'),
  analyticsController.balances
);
router.get(
  '/:groupId/summary',
  validate(groupIdParamSchema, 'params'),
  validate(monthQuerySchema, 'query'),
  analyticsController.summary
);
router.get(
  '/:groupId/activity',
  validate(groupIdParamSchema, 'params'),
  validate(paginationQuerySchema, 'query'),
  analyticsController.activity
);

// Munshi AI assistant
router.use('/:groupId/assistant', assistantRoutes);

export default router;
