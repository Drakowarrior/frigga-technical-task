import { Activity, Expense } from '../models/index.js';
import { AppError } from '../utils/AppError.js';
import { getGroupByIdForMember } from './group.service.js';
import { computeSplits } from './ledger.service.js';

function assertGroupMembers(group, userIds) {
  const memberSet = new Set(group.members.map((m) => String(m._id || m)));
  for (const id of userIds) {
    if (!memberSet.has(String(id))) {
      throw new AppError('Payer and all split participants must be members of the group', 400);
    }
  }
}

function populateExpense(query) {
  return query
    .populate('paidBy', 'name email')
    .populate('createdBy', 'name email')
    .populate('splits.user', 'name email');
}

export async function createExpense({ groupId, user, data }) {
  const group = await getGroupByIdForMember(groupId, user._id);

  const participantIds =
    data.splitType === 'equal'
      ? data.participants && data.participants.length > 0
        ? data.participants
        : group.members.map((m) => String(m._id))
      : (data.splits || []).map((s) => s.user);

  assertGroupMembers(group, [data.paidBy, ...participantIds]);

  const computedSplits = computeSplits({
    amount: data.amount,
    splitType: data.splitType,
    participants: participantIds,
    splits: data.splits,
  });

  const expense = await Expense.create({
    group: group._id,
    title: data.title,
    amount: data.amount,
    paidBy: data.paidBy,
    createdBy: user._id,
    category: data.category,
    date: data.date || new Date(),
    note: data.note || '',
    splitType: data.splitType,
    splits: computedSplits,
  });

  await Activity.create({
    group: group._id,
    actor: user._id,
    action: 'EXPENSE_ADDED',
    entityType: 'Expense',
    entityId: expense._id,
    summary: `${user.name} added "${expense.title}" (₹${(expense.amount / 100).toFixed(2)})`,
    metadata: { amount: expense.amount, category: expense.category },
  });

  return populateExpense(Expense.findById(expense._id));
}

export async function listGroupExpenses({ groupId, userId, page = 1, limit = 50, category }) {
  await getGroupByIdForMember(groupId, userId);

  const filter = { group: groupId };
  if (category) {
    filter.category = category;
  }

  const skip = (page - 1) * limit;
  const [expenses, total] = await Promise.all([
    populateExpense(Expense.find(filter).sort({ date: -1, createdAt: -1 }).skip(skip).limit(limit)),
    Expense.countDocuments(filter),
  ]);

  const totalPages = Math.max(1, Math.ceil(total / limit));
  return {
    expenses,
    pagination: {
      page,
      limit,
      total,
      totalPages,
      hasMore: page < totalPages,
    },
  };
}

export async function updateExpense({ groupId, expenseId, user, data }) {
  const group = await getGroupByIdForMember(groupId, user._id);

  const expense = await Expense.findOne({ _id: expenseId, group: group._id });
  if (!expense) {
    throw new AppError('Expense not found', 404);
  }

  if (String(expense.createdBy) !== String(user._id)) {
    throw new AppError('Only the expense creator can edit this expense', 403);
  }

  const nextPaidBy = data.paidBy ?? String(expense.paidBy);
  const nextAmount = data.amount ?? expense.amount;
  const nextSplitType = data.splitType ?? expense.splitType;

  const splitChanged =
    data.amount !== undefined ||
    data.splitType !== undefined ||
    data.participants !== undefined ||
    data.splits !== undefined;

  let nextSplits = expense.splits;

  if (splitChanged) {
    let participants = data.participants;
    if (nextSplitType === 'equal' && (!participants || participants.length === 0)) {
      participants = expense.splits.map((s) => String(s.user));
    }

    const participantIds =
      nextSplitType === 'equal' ? participants : (data.splits || []).map((s) => s.user);

    assertGroupMembers(group, [nextPaidBy, ...participantIds]);

    nextSplits = computeSplits({
      amount: nextAmount,
      splitType: nextSplitType,
      participants,
      splits: data.splits,
    });
  } else {
    assertGroupMembers(group, [nextPaidBy]);
  }

  if (data.title !== undefined) expense.title = data.title;
  if (data.category !== undefined) expense.category = data.category;
  if (data.date !== undefined) expense.date = data.date;
  if (data.note !== undefined) expense.note = data.note;

  expense.paidBy = nextPaidBy;
  expense.amount = nextAmount;
  expense.splitType = nextSplitType;
  expense.splits = nextSplits;

  await expense.save();

  await Activity.create({
    group: group._id,
    actor: user._id,
    action: 'EXPENSE_UPDATED',
    entityType: 'Expense',
    entityId: expense._id,
    summary: `${user.name} updated "${expense.title}" (₹${(expense.amount / 100).toFixed(2)})`,
    metadata: { amount: expense.amount, category: expense.category },
  });

  return populateExpense(Expense.findById(expense._id));
}

export async function deleteExpense({ groupId, expenseId, user }) {
  const group = await getGroupByIdForMember(groupId, user._id);

  const expense = await Expense.findOne({ _id: expenseId, group: group._id });
  if (!expense) {
    throw new AppError('Expense not found', 404);
  }

  if (String(expense.createdBy) !== String(user._id)) {
    throw new AppError('Only the expense creator can delete this expense', 403);
  }

  await expense.deleteOne();

  await Activity.create({
    group: group._id,
    actor: user._id,
    action: 'EXPENSE_DELETED',
    entityType: 'Expense',
    entityId: expense._id,
    summary: `${user.name} deleted "${expense.title}" (₹${(expense.amount / 100).toFixed(2)})`,
    metadata: { amount: expense.amount, category: expense.category },
  });
}
