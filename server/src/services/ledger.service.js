import { AppError } from '../utils/AppError.js';

/**
 * Computes deterministic integer-paise splits for an expense.
 *
 * @param {object} params
 * @param {number} params.amount - Total expense amount in integer paise (> 0).
 * @param {'equal'|'exact'|'percentage'} params.splitType
 * @param {string[]} [params.participants] - Member IDs for 'equal' split.
 * @param {Array<{user: string, amount?: number, percentage?: number}>} [params.splits]
 * @returns {Array<{user: string, amount: number, percentage?: number}>}
 */
export function computeSplits({ amount, splitType, participants = [], splits = [] }) {
  if (!Number.isInteger(amount) || amount <= 0) {
    throw new AppError('Expense amount must be a positive integer in paise', 400);
  }

  if (splitType === 'equal') {
    const rawUsers =
      participants.length > 0 ? participants : splits.map((item) => String(item.user));
    const uniqueUsers = [...new Set(rawUsers.map(String))];

    if (uniqueUsers.length === 0) {
      throw new AppError('At least one participant is required for an equal split', 400);
    }
    if (uniqueUsers.length !== rawUsers.length) {
      throw new AppError('Duplicate participants are not allowed in a split', 400);
    }

    // Sort user IDs deterministically so remainder paise allocation is always reproducible
    const sortedUsers = [...uniqueUsers].sort();
    const count = sortedUsers.length;
    const base = Math.floor(amount / count);
    const remainder = amount % count;

    return sortedUsers.map((userId, index) => ({
      user: userId,
      amount: base + (index < remainder ? 1 : 0),
    }));
  }

  if (splitType === 'exact') {
    if (!Array.isArray(splits) || splits.length === 0) {
      throw new AppError('Split entries are required for an exact split', 400);
    }

    const seen = new Set();
    let total = 0;

    const normalized = splits.map((item) => {
      const userId = String(item.user);
      if (seen.has(userId)) {
        throw new AppError('Duplicate participants are not allowed in a split', 400);
      }
      seen.add(userId);

      if (!Number.isInteger(item.amount) || item.amount < 0) {
        throw new AppError('Each exact split amount must be a non-negative integer in paise', 400);
      }
      total += item.amount;
      return { user: userId, amount: item.amount };
    });

    if (total !== amount) {
      throw new AppError(
        `Exact split amounts (${total} paise) must add up to the total expense (${amount} paise)`,
        400
      );
    }

    return normalized;
  }

  if (splitType === 'percentage') {
    if (!Array.isArray(splits) || splits.length === 0) {
      throw new AppError('Split entries are required for a percentage split', 400);
    }

    const seen = new Set();
    let totalPct = 0;

    const entries = splits.map((item) => {
      const userId = String(item.user);
      if (seen.has(userId)) {
        throw new AppError('Duplicate participants are not allowed in a split', 400);
      }
      seen.add(userId);

      if (
        typeof item.percentage !== 'number' ||
        Number.isNaN(item.percentage) ||
        item.percentage < 0
      ) {
        throw new AppError('Each split percentage must be a non-negative number', 400);
      }
      totalPct += item.percentage;

      const exactPaise = (amount * item.percentage) / 100;
      const flooredPaise = Math.floor(exactPaise);
      return {
        user: userId,
        percentage: item.percentage,
        flooredPaise,
        remainderFraction: exactPaise - flooredPaise,
      };
    });

    if (Math.abs(totalPct - 100) > 1e-6) {
      throw new AppError(`Split percentages (${totalPct}%) must add up to 100%`, 400);
    }

    // Hamilton (largest-remainder) method with deterministic userId tie-breaking
    // so integer paise shares always sum to `amount`.
    const allocated = entries.reduce((sum, e) => sum + e.flooredPaise, 0);
    let leftover = amount - allocated;

    const byRemainder = [...entries].sort((a, b) => {
      const diff = b.remainderFraction - a.remainderFraction;
      if (Math.abs(diff) > 1e-9) return diff;
      return a.user.localeCompare(b.user);
    });

    const extraPaiseMap = new Map();
    for (let i = 0; i < byRemainder.length && leftover > 0; i += 1) {
      extraPaiseMap.set(byRemainder[i].user, 1);
      leftover -= 1;
    }

    return entries.map((e) => ({
      user: e.user,
      amount: e.flooredPaise + (extraPaiseMap.get(e.user) || 0),
      percentage: e.percentage,
    }));
  }

  throw new AppError(`Unsupported split type: ${splitType}`, 400);
}

/**
 * Computes net balance in integer paise for each group member.
 *
 * Sign convention:
 * - Positive (> 0): others owe this member (net creditor).
 * - Negative (< 0): this member owes others (net debtor).
 * - Zero (= 0): all square.
 *
 * Invariant: sum of all members' net balances is always 0.
 *
 * @param {object} params
 * @param {string[]} params.memberIds
 * @param {Array<{paidBy: string|object, amount: number, splits: Array<{user: string|object, amount: number}>}>} params.expenses
 * @param {Array<{from: string|object, to: string|object, amount: number}>} params.settlements
 * @returns {Record<string, number>} Map of userId -> netPaise
 */
export function computeBalances({ memberIds, expenses = [], settlements = [] }) {
  const balances = {};
  for (const id of memberIds) {
    balances[String(id)] = 0;
  }

  for (const expense of expenses) {
    const payerId = String(expense.paidBy?._id || expense.paidBy);
    if (payerId in balances) {
      balances[payerId] += expense.amount;
    }

    for (const split of expense.splits || []) {
      const participantId = String(split.user?._id || split.user);
      if (participantId in balances) {
        balances[participantId] -= split.amount;
      }
    }
  }

  // Recording a settlement where `from` pays `to` reduces `from`'s debt (+amount)
  // and reduces `to`'s owed credit (-amount).
  for (const settlement of settlements) {
    const fromId = String(settlement.from?._id || settlement.from);
    const toId = String(settlement.to?._id || settlement.to);
    if (fromId in balances) {
      balances[fromId] += settlement.amount;
    }
    if (toId in balances) {
      balances[toId] -= settlement.amount;
    }
  }

  return balances;
}

/**
 * Greedy Settle-Up Algorithm (Minimum-Transactions Simplification)
 * ------------------------------------------------------------------
 * Problem: Given a group where members have pairwise debts from many shared expenses,
 * find a small set of direct payments that brings every member's balance to 0.
 *
 * Key Insight (Net-Balance Reduction):
 * Because money is conserved within the group, the sum of all members' net balances
 * is always 0. Individual pairwise edges don't matter — only each person's net position
 * (total paid minus total owed) matters. This immediately eliminates circular debts
 * (e.g., A owes B ₹100, B owes C ₹100, C owes A ₹100 -> everyone's net is 0 -> 0 txns).
 *
 * Algorithm:
 * 1. Partition members with non-zero balances into:
 *    - `creditors` (net > 0, owed money)
 *    - `debtors`   (net < 0, stored as positive `owes` amounts)
 * 2. Sort both lists descending by amount (with userId tie-breaker for determinism).
 * 3. Use two pointers (`i` on debtors, `j` on creditors). At each step, settle
 *    `transfer = min(debtor.owes, creditor.credit)` via `{ from: debtor, to: creditor, amount: transfer }`.
 *    Subtract `transfer` from both and advance whichever pointer hits 0.
 *
 * Complexity & Guarantees:
 * - Time: O(N log N) for sorting + O(N) for the two-pointer pass, where N = group members.
 * - Space: O(N).
 * - Transactions: At most N - 1 payments (since each step zeros out at least one person).
 *   While finding the strict global minimum for arbitrary graphs is NP-hard (subset-sum),
 *   greedy largest-to-largest matching is fast, deterministic, and near-optimal for real groups.
 *
 * @param {Record<string, number>} balances - Map of userId -> netPaise
 * @returns {Array<{from: string, to: string, amount: number}>}
 */
export function simplifyDebts(balances) {
  const creditors = [];
  const debtors = [];

  for (const [userId, net] of Object.entries(balances)) {
    if (net > 0) {
      creditors.push({ user: userId, amount: net });
    } else if (net < 0) {
      debtors.push({ user: userId, amount: -net });
    }
  }

  creditors.sort((a, b) => b.amount - a.amount || a.user.localeCompare(b.user));
  debtors.sort((a, b) => b.amount - a.amount || a.user.localeCompare(b.user));

  const transactions = [];
  let i = 0;
  let j = 0;

  while (i < debtors.length && j < creditors.length) {
    const debtor = debtors[i];
    const creditor = creditors[j];
    const transfer = Math.min(debtor.amount, creditor.amount);

    if (transfer > 0) {
      transactions.push({
        from: debtor.user,
        to: creditor.user,
        amount: transfer,
      });
    }

    debtor.amount -= transfer;
    creditor.amount -= transfer;

    if (debtor.amount === 0) i += 1;
    if (creditor.amount === 0) j += 1;
  }

  return transactions;
}
