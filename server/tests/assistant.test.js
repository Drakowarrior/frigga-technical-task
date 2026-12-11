import { jest } from '@jest/globals';
import request from 'supertest';
import app from '../src/app.js';
import { env } from '../src/config/env.js';
import { Expense } from '../src/models/index.js';
import { clearTestDB, closeTestDB, connectTestDB } from './helpers/db.js';

async function registerUser(userData) {
  const agent = request.agent(app);
  const res = await agent.post('/api/auth/register').send(userData);
  return { agent, user: res.body.data.user };
}

function mockGroqSuccess(content) {
  return jest.spyOn(globalThis, 'fetch').mockResolvedValue({
    ok: true,
    status: 200,
    json: async () => ({
      choices: [{ message: { content } }],
    }),
  });
}

describe('Munshi AI Assistant API (/api/groups/:groupId/assistant)', () => {
  const originalKey = env.groqApiKey;

  beforeAll(async () => {
    await connectTestDB();
  });

  beforeEach(() => {
    env.groqApiKey = 'test-groq-key';
  });

  afterEach(async () => {
    jest.restoreAllMocks();
    env.groqApiKey = originalKey;
    await clearTestDB();
  });

  afterAll(async () => {
    await closeTestDB();
  });

  async function setupSeededTestGroup() {
    const aarav = await registerUser({
      name: 'Aarav Sharma',
      email: 'aarav@khatamate.in',
      password: 'Password123!',
    });
    const rohan = await registerUser({
      name: 'Rohan Verma',
      email: 'rohan@khatamate.in',
      password: 'Password123!',
    });
    const outsider = await registerUser({
      name: 'Outsider User',
      email: 'outsider@khatamate.in',
      password: 'Password123!',
    });

    const groupRes = await aarav.agent.post('/api/groups').send({ name: 'Indiranagar Flat 402' });
    const group = groupRes.body.data.group;
    await rohan.agent.post('/api/groups/join').send({ inviteCode: group.inviteCode });

    await aarav.agent.post(`/api/groups/${group._id}/expenses`).send({
      title: 'ACT Fibernet',
      amount: 120000, // Rs 1,200.00
      paidBy: aarav.user._id,
      category: 'Wifi',
      splitType: 'equal',
    });

    return { group, aarav, rohan, outsider };
  }

  it('chats with Munshi and injects group balances, expenses, and summary into the prompt', async () => {
    const { group, aarav } = await setupSeededTestGroup();
    const fetchSpy = mockGroqSuccess('Rohan Verma owes Aarav Sharma ₹600.00.');

    const res = await aarav.agent.post(`/api/groups/${group._id}/assistant/chat`).send({
      message: 'Who owes whom right now?',
      history: [{ role: 'user', content: 'Hi Munshi' }],
    });

    expect(res.status).toBe(200);
    expect(res.body).toEqual({
      success: true,
      reply: 'Rohan Verma owes Aarav Sharma ₹600.00.',
    });

    expect(fetchSpy).toHaveBeenCalledTimes(1);
    const [, options] = fetchSpy.mock.calls[0];
    const sentBody = JSON.parse(options.body);
    expect(sentBody.reasoning_effort).toBe('low');

    const systemContent = sentBody.messages[0].content;
    expect(systemContent).toContain('Indiranagar Flat 402');
    expect(systemContent).toContain('ACT Fibernet');
    expect(systemContent).toContain('₹1200.00');
    expect(systemContent).toContain('Rohan Verma');
  });

  it('returns 503 when GROQ_API_KEY is missing', async () => {
    const { group, aarav } = await setupSeededTestGroup();
    env.groqApiKey = '';

    const res = await aarav.agent
      .post(`/api/groups/${group._id}/assistant/chat`)
      .send({ message: 'How much did we spend?' });

    expect(res.status).toBe(503);
    expect(res.body).toEqual({
      success: false,
      message: 'AI assistant is not configured',
    });
  });

  it('blocks non-members with 403', async () => {
    const { group, outsider } = await setupSeededTestGroup();

    const res = await outsider.agent
      .post(`/api/groups/${group._id}/assistant/chat`)
      .send({ message: 'Show me balances' });

    expect(res.status).toBe(403);
    expect(res.body.success).toBe(false);
  });

  it('returns 400 on invalid chat body', async () => {
    const { group, aarav } = await setupSeededTestGroup();

    const res = await aarav.agent
      .post(`/api/groups/${group._id}/assistant/chat`)
      .send({ message: '' });

    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
    expect(res.body.message).toBe('Validation failed');
  });

  it('retries once on upstream 5xx and returns clean 502 error if still failing', async () => {
    const { group, aarav } = await setupSeededTestGroup();
    const fetchSpy = jest.spyOn(globalThis, 'fetch').mockResolvedValue({
      ok: false,
      status: 500,
      json: async () => ({}),
    });

    const res = await aarav.agent
      .post(`/api/groups/${group._id}/assistant/chat`)
      .send({ message: 'What is my balance?' });

    expect(fetchSpy).toHaveBeenCalledTimes(2);
    expect(res.status).toBe(502);
    expect(res.body.success).toBe(false);
  });

  it('parses natural language into a valid expense draft without saving to the database', async () => {
    const { group, aarav, rohan } = await setupSeededTestGroup();
    const countBefore = await Expense.countDocuments({ group: group._id });

    mockGroqSuccess(
      JSON.stringify({
        title: 'Wifi bill',
        amount: 120000,
        paidBy: aarav.user._id,
        category: 'Wifi',
        splitType: 'equal',
        participants: [aarav.user._id, rohan.user._id],
        note: '',
      })
    );

    const res = await aarav.agent
      .post(`/api/groups/${group._id}/assistant/parse-expense`)
      .send({ text: 'paid 1200 for wifi, split equally between me and Rohan' });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.draft).toMatchObject({
      title: 'Wifi bill',
      amount: 120000,
      paidBy: aarav.user._id,
      category: 'Wifi',
      splitType: 'equal',
    });
    expect(res.body.draft.splits).toHaveLength(2);

    const countAfter = await Expense.countDocuments({ group: group._id });
    expect(countAfter).toBe(countBefore);
  });

  it('rejects a parsed expense draft when a participant is not in the group (422)', async () => {
    const { group, aarav, outsider } = await setupSeededTestGroup();

    mockGroqSuccess(
      JSON.stringify({
        title: 'Dinner',
        amount: 80000,
        paidBy: aarav.user._id,
        category: 'Dining Out',
        splitType: 'equal',
        participants: [aarav.user._id, outsider.user._id],
      })
    );

    const res = await aarav.agent
      .post(`/api/groups/${group._id}/assistant/parse-expense`)
      .send({ text: 'paid 800 for dinner with Outsider' });

    expect(res.status).toBe(422);
    expect(res.body.success).toBe(false);
    expect(res.body.message).toMatch(/not members of this group/i);
  });
});
