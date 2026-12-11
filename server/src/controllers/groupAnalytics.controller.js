import { asyncHandler } from '../utils/asyncHandler.js';
import {
  getGroupActivity,
  getGroupBalances,
  getMonthlyCategorySummary,
} from '../services/groupAnalytics.service.js';

export const balances = asyncHandler(async (req, res) => {
  const result = await getGroupBalances({
    groupId: req.params.groupId,
    userId: req.user._id,
  });

  res.status(200).json({
    success: true,
    data: result,
  });
});

export const summary = asyncHandler(async (req, res) => {
  const result = await getMonthlyCategorySummary({
    groupId: req.params.groupId,
    userId: req.user._id,
    month: req.query.month,
  });

  res.status(200).json({
    success: true,
    data: result,
  });
});

export const activity = asyncHandler(async (req, res) => {
  const result = await getGroupActivity({
    groupId: req.params.groupId,
    userId: req.user._id,
    page: req.query.page,
    limit: req.query.limit,
  });

  res.status(200).json({
    success: true,
    data: result,
  });
});
