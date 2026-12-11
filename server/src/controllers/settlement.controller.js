import { asyncHandler } from '../utils/asyncHandler.js';
import { createSettlement, listGroupSettlements } from '../services/settlement.service.js';

export const create = asyncHandler(async (req, res) => {
  const settlement = await createSettlement({
    groupId: req.params.groupId,
    user: req.user,
    data: req.body,
  });

  res.status(201).json({
    success: true,
    data: { settlement },
  });
});

export const list = asyncHandler(async (req, res) => {
  const result = await listGroupSettlements({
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
