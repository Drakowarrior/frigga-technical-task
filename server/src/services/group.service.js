import crypto from 'node:crypto';
import mongoose from 'mongoose';
import { Activity, Expense, Group, Settlement } from '../models/index.js';
import { AppError } from '../utils/AppError.js';

const INVITE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const INVITE_LENGTH = 6;

async function generateUniqueInviteCode() {
  for (let attempt = 0; attempt < 10; attempt += 1) {
    let code = '';
    for (let i = 0; i < INVITE_LENGTH; i += 1) {
      code += INVITE_ALPHABET[crypto.randomInt(0, INVITE_ALPHABET.length)];
    }
    const existing = await Group.exists({ inviteCode: code });
    if (!existing) {
      return code;
    }
  }
  throw new AppError('Could not generate a unique invite code. Please try again.', 500);
}

export async function createGroup({ name, description, user }) {
  const inviteCode = await generateUniqueInviteCode();

  const group = await Group.create({
    name,
    description: description || '',
    inviteCode,
    members: [user._id],
    createdBy: user._id,
  });

  await Activity.create({
    group: group._id,
    actor: user._id,
    action: 'GROUP_CREATED',
    entityType: 'Group',
    entityId: group._id,
    summary: `${user.name} created "${group.name}"`,
  });

  return Group.findById(group._id)
    .populate('members', 'name email')
    .populate('createdBy', 'name email');
}

export async function joinGroupByInviteCode({ inviteCode, user }) {
  const normalizedCode = inviteCode.trim().toUpperCase();
  const group = await Group.findOne({ inviteCode: normalizedCode });

  if (!group) {
    throw new AppError('No group found with that invite code', 404);
  }

  const alreadyMember = group.members.some((memberId) => String(memberId) === String(user._id));
  if (alreadyMember) {
    throw new AppError('You are already a member of this group', 409);
  }

  group.members.push(user._id);
  await group.save();

  await Activity.create({
    group: group._id,
    actor: user._id,
    action: 'MEMBER_JOINED',
    entityType: 'Group',
    entityId: group._id,
    summary: `${user.name} joined "${group.name}"`,
  });

  return Group.findById(group._id)
    .populate('members', 'name email')
    .populate('createdBy', 'name email');
}

export async function listMyGroups(userId) {
  const groups = await Group.find({ members: userId })
    .populate('members', 'name email')
    .populate('createdBy', 'name email')
    .sort({ updatedAt: -1 })
    .lean();

  if (groups.length === 0) {
    return [];
  }

  const groupIds = groups.map((g) => g._id);
  const userObjId = new mongoose.Types.ObjectId(userId);

  const [paidRows, owedRows, settleFromRows, settleToRows] = await Promise.all([
    Expense.aggregate([
      { $match: { group: { $in: groupIds }, paidBy: userObjId } },
      { $group: { _id: '$group', total: { $sum: '$amount' } } },
    ]),
    Expense.aggregate([
      { $match: { group: { $in: groupIds }, 'splits.user': userObjId } },
      { $unwind: '$splits' },
      { $match: { 'splits.user': userObjId } },
      { $group: { _id: '$group', total: { $sum: '$splits.amount' } } },
    ]),
    Settlement.aggregate([
      { $match: { group: { $in: groupIds }, from: userObjId } },
      { $group: { _id: '$group', total: { $sum: '$amount' } } },
    ]),
    Settlement.aggregate([
      { $match: { group: { $in: groupIds }, to: userObjId } },
      { $group: { _id: '$group', total: { $sum: '$amount' } } },
    ]),
  ]);

  const netByGroup = new Map(groupIds.map((gId) => [String(gId), 0]));

  for (const row of paidRows) {
    const key = String(row._id);
    netByGroup.set(key, (netByGroup.get(key) || 0) + row.total);
  }
  for (const row of owedRows) {
    const key = String(row._id);
    netByGroup.set(key, (netByGroup.get(key) || 0) - row.total);
  }
  for (const row of settleFromRows) {
    const key = String(row._id);
    netByGroup.set(key, (netByGroup.get(key) || 0) + row.total);
  }
  for (const row of settleToRows) {
    const key = String(row._id);
    netByGroup.set(key, (netByGroup.get(key) || 0) - row.total);
  }

  return groups.map((g) => ({
    ...g,
    myNetPaise: netByGroup.get(String(g._id)) || 0,
  }));
}

export async function getGroupByIdForMember(groupId, userId) {
  if (!mongoose.isValidObjectId(groupId)) {
    throw new AppError('Invalid group ID', 400);
  }

  const group = await Group.findById(groupId)
    .populate('members', 'name email')
    .populate('createdBy', 'name email');

  if (!group) {
    throw new AppError('Group not found', 404);
  }

  const isMember = group.members.some((member) => String(member._id) === String(userId));
  if (!isMember) {
    throw new AppError('You do not have access to this group', 403);
  }

  return group;
}
