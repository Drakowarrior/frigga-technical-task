import { asyncHandler } from '../utils/asyncHandler.js';
import {
  createGroup,
  getGroupByIdForMember,
  joinGroupByInviteCode,
  listMyGroups,
} from '../services/group.service.js';

export const create = asyncHandler(async (req, res) => {
  const group = await createGroup({
    ...req.body,
    user: req.user,
  });

  res.status(201).json({
    success: true,
    data: { group },
  });
});

export const join = asyncHandler(async (req, res) => {
  const group = await joinGroupByInviteCode({
    inviteCode: req.body.inviteCode,
    user: req.user,
  });

  res.status(200).json({
    success: true,
    data: { group },
  });
});

export const listMine = asyncHandler(async (req, res) => {
  const groups = await listMyGroups(req.user._id);

  res.status(200).json({
    success: true,
    data: { groups },
  });
});

export const getOne = asyncHandler(async (req, res) => {
  const group = await getGroupByIdForMember(req.params.groupId, req.user._id);

  res.status(200).json({
    success: true,
    data: { group },
  });
});
