import { asyncHandler } from '../utils/asyncHandler.js';
import {
  createExpense,
  deleteExpense,
  listGroupExpenses,
  updateExpense,
} from '../services/expense.service.js';

export const create = asyncHandler(async (req, res) => {
  const expense = await createExpense({
    groupId: req.params.groupId,
    user: req.user,
    data: req.body,
  });

  res.status(201).json({
    success: true,
    data: { expense },
  });
});

export const list = asyncHandler(async (req, res) => {
  const result = await listGroupExpenses({
    groupId: req.params.groupId,
    userId: req.user._id,
    page: req.query.page,
    limit: req.query.limit,
    category: req.query.category,
  });

  res.status(200).json({
    success: true,
    data: result,
  });
});

export const update = asyncHandler(async (req, res) => {
  const expense = await updateExpense({
    groupId: req.params.groupId,
    expenseId: req.params.expenseId,
    user: req.user,
    data: req.body,
  });

  res.status(200).json({
    success: true,
    data: { expense },
  });
});

export const remove = asyncHandler(async (req, res) => {
  await deleteExpense({
    groupId: req.params.groupId,
    expenseId: req.params.expenseId,
    user: req.user,
  });

  res.status(200).json({
    success: true,
    message: 'Expense deleted successfully',
  });
});
