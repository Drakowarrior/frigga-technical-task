import { asyncHandler } from '../utils/asyncHandler.js';
import { chatWithMunshi, parseExpenseWithMunshi } from '../services/assistant.service.js';

export const chat = asyncHandler(async (req, res) => {
  const reply = await chatWithMunshi({
    groupId: req.params.groupId,
    user: req.user,
    message: req.body.message,
    history: req.body.history,
  });

  res.status(200).json({
    success: true,
    reply,
  });
});

export const parseExpense = asyncHandler(async (req, res) => {
  const draft = await parseExpenseWithMunshi({
    groupId: req.params.groupId,
    user: req.user,
    text: req.body.text,
  });

  res.status(200).json({
    success: true,
    draft,
  });
});
