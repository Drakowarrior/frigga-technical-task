import mongoose from 'mongoose';
import { Activity, Expense, Settlement } from '../models/index.js';
import { getGroupByIdForMember } from './group.service.js';
import { computeBalances, simplifyDebts } from './ledger.service.js';

export async function getGroupBalances({ groupId, userId }) {
  const group = await getGroupByIdForMember(groupId, userId);

  const [expenses, settlements] = await Promise.all([
    Expense.find({ group: group._id }).select('amount paidBy splits').lean(),
    Settlement.find({ group: group._id }).select('from to amount').lean(),
  ]);

  const memberIds = group.members.map((m) => String(m._id));
  const netMap = computeBalances({ memberIds, expenses, settlements });
  const rawDebts = simplifyDebts(netMap);

  const userMap = new Map(
    group.members.map((m) => [String(m._id), { _id: m._id, name: m.name, email: m.email }])
  );

  const balances = group.members.map((m) => ({
    user: userMap.get(String(m._id)),
    netPaise: netMap[String(m._id)] || 0,
  }));

  const simplifiedDebts = rawDebts.map((txn) => ({
    from: userMap.get(txn.from),
    to: userMap.get(txn.to),
    amount: txn.amount,
  }));

  return { balances, simplifiedDebts };
}

function resolveMonthRange(monthParam) {
  const now = new Date();
  const targetMonth =
    monthParam || `${now.getUTCFullYear()}-${String(now.getUTCMonth() + 1).padStart(2, '0')}`;

  const [yearStr, monthStr] = targetMonth.split('-');
  const year = Number(yearStr);
  const monthIndex = Number(monthStr) - 1;

  const start = new Date(Date.UTC(year, monthIndex, 1, 0, 0, 0, 0));
  const end = new Date(Date.UTC(year, monthIndex + 1, 1, 0, 0, 0, 0));

  return { month: targetMonth, start, end };
}

export async function getMonthlyCategorySummary({ groupId, userId, month }) {
  await getGroupByIdForMember(groupId, userId);

  const { month: resolvedMonth, start, end } = resolveMonthRange(month);

  const rows = await Expense.aggregate([
    {
      $match: {
        group: new mongoose.Types.ObjectId(groupId),
        date: { $gte: start, $lt: end },
      },
    },
    {
      $group: {
        _id: '$category',
        totalPaise: { $sum: '$amount' },
        count: { $sum: 1 },
      },
    },
    { $sort: { totalPaise: -1, _id: 1 } },
  ]);

  const byCategory = rows.map((r) => ({
    category: r._id,
    totalPaise: r.totalPaise,
    count: r.count,
  }));

  const totalPaise = byCategory.reduce((sum, item) => sum + item.totalPaise, 0);

  return {
    month: resolvedMonth,
    totalPaise,
    byCategory,
  };
}

export async function getGroupActivity({ groupId, userId, page = 1, limit = 20 }) {
  await getGroupByIdForMember(groupId, userId);

  const filter = { group: groupId };
  const skip = (page - 1) * limit;

  const [items, total] = await Promise.all([
    Activity.find(filter)
      .populate('actor', 'name email')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit),
    Activity.countDocuments(filter),
  ]);

  const totalPages = Math.max(1, Math.ceil(total / limit));

  return {
    items,
    pagination: {
      page,
      limit,
      total,
      totalPages,
      hasMore: page < totalPages,
    },
  };
}
