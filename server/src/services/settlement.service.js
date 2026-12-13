import { Activity, Settlement } from '../models/index.js';
import { AppError } from '../utils/AppError.js';
import { getGroupByIdForMember } from './group.service.js';

function populateSettlement(query) {
  return query
    .populate('from', 'name email')
    .populate('to', 'name email')
    .populate('createdBy', 'name email');
}

export async function createSettlement({ groupId, user, data }) {
  const group = await getGroupByIdForMember(groupId, user._id);

  const memberSet = new Set(group.members.map((m) => String(m._id)));
  if (!memberSet.has(String(data.from)) || !memberSet.has(String(data.to))) {
    throw new AppError('Both payer and recipient must be members of the group', 400);
  }

  if (String(data.from) !== String(user._id) && String(data.to) !== String(user._id)) {
    throw new AppError('You can only record settlements you are involved in', 403);
  }

  const settlement = await Settlement.create({
    group: group._id,
    from: data.from,
    to: data.to,
    amount: data.amount,
    date: data.date || new Date(),
    note: data.note || '',
    createdBy: user._id,
  });

  const memberMap = new Map(group.members.map((m) => [String(m._id), m.name]));
  const fromName = memberMap.get(String(data.from)) || 'Member';
  const toName = memberMap.get(String(data.to)) || 'Member';

  await Activity.create({
    group: group._id,
    actor: user._id,
    action: 'SETTLEMENT_RECORDED',
    entityType: 'Settlement',
    entityId: settlement._id,
    summary: `${fromName} paid ${toName} ₹${(settlement.amount / 100).toFixed(2)}`,
    metadata: { amount: settlement.amount },
  });

  return populateSettlement(Settlement.findById(settlement._id));
}

export async function listGroupSettlements({ groupId, userId, page = 1, limit = 50 }) {
  await getGroupByIdForMember(groupId, userId);

  const filter = { group: groupId };
  const skip = (page - 1) * limit;

  const [settlements, total] = await Promise.all([
    populateSettlement(
      Settlement.find(filter).sort({ date: -1, createdAt: -1 }).skip(skip).limit(limit)
    ),
    Settlement.countDocuments(filter),
  ]);

  const totalPages = Math.max(1, Math.ceil(total / limit));
  return {
    settlements,
    pagination: {
      page,
      limit,
      total,
      totalPages,
      hasMore: page < totalPages,
    },
  };
}
