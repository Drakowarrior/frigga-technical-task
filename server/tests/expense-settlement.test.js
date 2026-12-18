import request from 'supertest';
import app from '../src/app.js';
import { clearTestDB, closeTestDB, connectTestDB } from './helpers/db.js';

async function registerUser(userData) {
  const agent = request.agent(app);
  const res = await agent.post('/api/auth/register').send(userData);
  return { agent, user: res.body.data.user };
}

describe('Expenses, Settlements, Balances, Summary & Activity APIs', () => {
  beforeAll(async () => {
    await connectTestDB();
  });

  afterEach(async () => {
    await clearTestDB();
  });

  afterAll(async () => {
    await closeTestDB();
  });

  async function setupGroupWithThreeMembers() {
    const aarav = await registerUser({
      name: 'Aarav Sharma',
      email: 'aarav@khatamate.in',
      password: 'Password123!',
    });
    const priya = await registerUser({
      name: 'Priya Nair',
      email: 'priya@khatamate.in',
      password: 'Password123!',
    });
    const rohan = await registerUser({
      name: 'Rohan Verma',
      email: 'rohan@khatamate.in',
      password: 'Password123!',
    });

    const groupRes = await aarav.agent.post('/api/groups').send({ name: 'Indiranagar Flat 402' });
    const group = groupRes.body.data.group;

    await priya.agent.post('/api/groups/join').send({ inviteCode: group.inviteCode });
    await rohan.agent.post('/api/groups/join').send({ inviteCode: group.inviteCode });

    return { group, aarav, priya, rohan };
  }

  it('creates equal, exact, and percentage expenses and rejects non-member participants', async () => {
    const { group, aarav, priya, rohan } = await setupGroupWithThreeMembers();
    const outsider = await registerUser({
      name: 'Outsider',
      email: 'outsider@khatamate.in',
      password: 'Password123!',
    });

    // Equal split of 10000 paise (Rs 100) across 3 members
    const equalRes = await aarav.agent.post(`/api/groups/${group._id}/expenses`).send({
      title: 'Chai & Samosas',
      amount: 10000,
      paidBy: aarav.user._id,
      category: 'Chai & Snacks',
      splitType: 'equal',
    });
    expect(equalRes.status).toBe(201);
    expect(equalRes.body.data.expense.splits).toHaveLength(3);
    const equalSum = equalRes.body.data.expense.splits.reduce((s, i) => s + i.amount, 0);
    expect(equalSum).toBe(10000);

    // Exact split
    const exactRes = await priya.agent.post(`/api/groups/${group._id}/expenses`).send({
      title: 'BigBasket Groceries',
      amount: 50000,
      paidBy: priya.user._id,
      category: 'Groceries',
      splitType: 'exact',
      splits: [
        { user: aarav.user._id, amount: 20000 },
        { user: priya.user._id, amount: 20000 },
        { user: rohan.user._id, amount: 10000 },
      ],
    });
    expect(exactRes.status).toBe(201);

    // Non-member participant rejected with 400
    const badMemberRes = await aarav.agent.post(`/api/groups/${group._id}/expenses`).send({
      title: 'Invalid Split',
      amount: 10000,
      paidBy: aarav.user._id,
      category: 'Other',
      splitType: 'equal',
      participants: [aarav.user._id, outsider.user._id],
    });
    expect(badMemberRes.status).toBe(400);
    expect(badMemberRes.body.success).toBe(false);

    // List expenses with category filter
    const listRes = await rohan.agent.get(`/api/groups/${group._id}/expenses?category=Groceries`);
    expect(listRes.status).toBe(200);
    expect(listRes.body.data.expenses).toHaveLength(1);
    expect(listRes.body.data.expenses[0].title).toBe('BigBasket Groceries');

    // Reject amounts exceeding MAX_AMOUNT_PAISE (unsafe / absurd amounts)
    const hugeRes = await aarav.agent.post(`/api/groups/${group._id}/expenses`).send({
      title: 'Overflow Bill',
      amount: 10_000_000_000,
      paidBy: aarav.user._id,
      category: 'Other',
      splitType: 'equal',
    });
    expect(hugeRes.status).toBe(400);
    expect(hugeRes.body.success).toBe(false);
  });

  it('validates expense amount, title, and split participant boundaries', async () => {
    const { group, aarav, priya } = await setupGroupWithThreeMembers();
    const expensesUrl = `/api/groups/${group._id}/expenses`;
    const baseExpense = {
      title: 'Boundary expense',
      amount: 1,
      paidBy: aarav.user._id,
      splitType: 'equal',
    };

    const minimumAmount = await aarav.agent.post(expensesUrl).send(baseExpense);
    expect(minimumAmount.status).toBe(201);

    const maximumAmount = await aarav.agent.post(expensesUrl).send({
      ...baseExpense,
      title: 'x'.repeat(120),
      amount: 1_000_000_000,
    });
    expect(maximumAmount.status).toBe(201);

    for (const amount of [0, -1, 1.5, 1_000_000_001]) {
      const response = await aarav.agent.post(expensesUrl).send({ ...baseExpense, amount });
      expect(response.status).toBe(400);
    }

    for (const title of ['', '   ', 'x'.repeat(121)]) {
      const response = await aarav.agent.post(expensesUrl).send({ ...baseExpense, title });
      expect(response.status).toBe(400);
    }

    const duplicateEqualParticipants = await aarav.agent.post(expensesUrl).send({
      ...baseExpense,
      participants: [aarav.user._id, aarav.user._id],
    });
    expect(duplicateEqualParticipants.status).toBe(400);

    const duplicateExactSplitUsers = await aarav.agent.post(expensesUrl).send({
      ...baseExpense,
      splitType: 'exact',
      splits: [
        { user: aarav.user._id, amount: 1 },
        { user: aarav.user._id, amount: 0 },
      ],
    });
    expect(duplicateExactSplitUsers.status).toBe(400);

    const duplicatePercentageSplitUsers = await aarav.agent.post(expensesUrl).send({
      ...baseExpense,
      splitType: 'percentage',
      splits: [
        { user: aarav.user._id, percentage: 50 },
        { user: aarav.user._id, percentage: 50 },
      ],
    });
    expect(duplicatePercentageSplitUsers.status).toBe(400);

    const updateDuplicateParticipants = await aarav.agent
      .patch(`${expensesUrl}/${minimumAmount.body.data.expense._id}`)
      .send({ participants: [aarav.user._id, priya.user._id, priya.user._id] });
    expect(updateDuplicateParticipants.status).toBe(400);
  });

  it('enforces creator-only edit and delete on expenses', async () => {
    const { group, aarav, priya } = await setupGroupWithThreeMembers();

    const createRes = await aarav.agent.post(`/api/groups/${group._id}/expenses`).send({
      title: 'ACT Fibernet',
      amount: 120000,
      paidBy: aarav.user._id,
      category: 'Wifi',
      splitType: 'equal',
    });
    const expenseId = createRes.body.data.expense._id;

    // Non-creator cannot edit -> 403
    const forbiddenEdit = await priya.agent
      .patch(`/api/groups/${group._id}/expenses/${expenseId}`)
      .send({ title: 'Hacked Wifi' });
    expect(forbiddenEdit.status).toBe(403);

    // Non-creator cannot delete -> 403
    const forbiddenDelete = await priya.agent.delete(
      `/api/groups/${group._id}/expenses/${expenseId}`
    );
    expect(forbiddenDelete.status).toBe(403);

    // Creator can edit -> 200
    const creatorEdit = await aarav.agent
      .patch(`/api/groups/${group._id}/expenses/${expenseId}`)
      .send({ amount: 150000, title: 'ACT Fibernet Pro' });
    expect(creatorEdit.status).toBe(200);
    expect(creatorEdit.body.data.expense.amount).toBe(150000);
    expect(creatorEdit.body.data.expense.splits.reduce((s, i) => s + i.amount, 0)).toBe(150000);

    // Creator can delete -> 200
    const creatorDelete = await aarav.agent.delete(
      `/api/groups/${group._id}/expenses/${expenseId}`
    );
    expect(creatorDelete.status).toBe(200);
  });

  it('computes balances, simplified debts, and updates them after recording a settlement', async () => {
    const { group, aarav, priya, rohan } = await setupGroupWithThreeMembers();

    // Aarav pays 30000 paise (Rs 300) split equally -> Aarav +20000, Priya -10000, Rohan -10000
    await aarav.agent.post(`/api/groups/${group._id}/expenses`).send({
      title: 'Electricity Bill',
      amount: 30000,
      paidBy: aarav.user._id,
      category: 'Utilities',
      splitType: 'equal',
    });

    const balBefore = await aarav.agent.get(`/api/groups/${group._id}/balances`);
    expect(balBefore.status).toBe(200);
    expect(balBefore.body.data.simplifiedDebts).toHaveLength(2);

    // Priya settles 10000 paise with Aarav
    const settleRes = await priya.agent.post(`/api/groups/${group._id}/settlements`).send({
      from: priya.user._id,
      to: aarav.user._id,
      amount: 10000,
      note: 'UPI transfer',
    });
    expect(settleRes.status).toBe(201);

    // Self-settlement rejected with 400
    const selfSettle = await priya.agent.post(`/api/groups/${group._id}/settlements`).send({
      from: priya.user._id,
      to: priya.user._id,
      amount: 5000,
    });
    expect(selfSettle.status).toBe(400);

    // Third-party settlement forged by another member rejected with 403
    const forgedSettle = await rohan.agent.post(`/api/groups/${group._id}/settlements`).send({
      from: priya.user._id,
      to: aarav.user._id,
      amount: 5000,
    });
    expect(forgedSettle.status).toBe(403);

    const balAfter = await rohan.agent.get(`/api/groups/${group._id}/balances`);
    expect(balAfter.status).toBe(200);
    expect(balAfter.body.data.simplifiedDebts).toHaveLength(1);
    expect(balAfter.body.data.simplifiedDebts[0]).toMatchObject({
      from: { _id: rohan.user._id },
      to: { _id: aarav.user._id },
      amount: 10000,
    });

    const listSettle = await aarav.agent.get(`/api/groups/${group._id}/settlements`);
    expect(listSettle.status).toBe(200);
    expect(listSettle.body.data.settlements).toHaveLength(1);
  });

  it('returns monthly category summary and paginated activity feed newest first', async () => {
    const { group, aarav, priya } = await setupGroupWithThreeMembers();
    const targetDate = '2026-12-05T10:00:00.000Z';

    await aarav.agent.post(`/api/groups/${group._id}/expenses`).send({
      title: 'December Rent',
      amount: 2400000,
      paidBy: aarav.user._id,
      category: 'Rent',
      date: targetDate,
      splitType: 'equal',
    });

    await priya.agent.post(`/api/groups/${group._id}/expenses`).send({
      title: 'Filter Coffee',
      amount: 15000,
      paidBy: priya.user._id,
      category: 'Chai & Snacks',
      date: targetDate,
      splitType: 'equal',
    });

    const summaryRes = await aarav.agent.get(`/api/groups/${group._id}/summary?month=2026-12`);
    expect(summaryRes.status).toBe(200);
    expect(summaryRes.body.data.month).toBe('2026-12');
    expect(summaryRes.body.data.totalPaise).toBe(2415000);
    expect(summaryRes.body.data.byCategory[0]).toMatchObject({
      category: 'Rent',
      totalPaise: 2400000,
      count: 1,
    });

    const badMonthRes = await aarav.agent.get(`/api/groups/${group._id}/summary?month=12-2026`);
    expect(badMonthRes.status).toBe(400);

    // Activity feed: GROUP_CREATED + 2 MEMBER_JOINED + 2 EXPENSE_ADDED = 5 items
    const page1 = await aarav.agent.get(`/api/groups/${group._id}/activity?page=1&limit=2`);
    expect(page1.status).toBe(200);
    expect(page1.body.data.items).toHaveLength(2);
    expect(page1.body.data.pagination).toMatchObject({
      page: 1,
      limit: 2,
      total: 5,
      totalPages: 3,
      hasMore: true,
    });
    expect(page1.body.data.items[0].summary).toMatch(/Filter Coffee/);
  });
});
