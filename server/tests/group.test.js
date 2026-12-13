import request from 'supertest';
import app from '../src/app.js';
import { clearTestDB, closeTestDB, connectTestDB } from './helpers/db.js';

async function createAuthenticatedAgent(userData) {
  const agent = request.agent(app);
  const res = await agent.post('/api/auth/register').send(userData);
  return { agent, user: res.body.data.user };
}

describe('Groups API (/api/groups)', () => {
  beforeAll(async () => {
    await connectTestDB();
  });

  afterEach(async () => {
    await clearTestDB();
  });

  afterAll(async () => {
    await closeTestDB();
  });

  const aaravData = {
    name: 'Aarav Sharma',
    email: 'aarav@khatamate.in',
    password: 'Password123!',
  };

  const priyaData = {
    name: 'Priya Nair',
    email: 'priya@khatamate.in',
    password: 'Password123!',
  };

  const rohanData = {
    name: 'Rohan Verma',
    email: 'rohan@khatamate.in',
    password: 'Password123!',
  };

  it('rejects unauthenticated requests to group endpoints with 401', async () => {
    const res = await request(app).get('/api/groups');
    expect(res.status).toBe(401);
    expect(res.body.success).toBe(false);
  });

  it('creates a group with unique inviteCode and lists it for the creator', async () => {
    const { agent: aaravAgent, user: aarav } = await createAuthenticatedAgent(aaravData);

    const createRes = await aaravAgent.post('/api/groups').send({
      name: 'Indiranagar Flat 402',
      description: 'Monthly rent and chai runs',
    });

    expect(createRes.status).toBe(201);
    expect(createRes.body.success).toBe(true);
    const { group } = createRes.body.data;
    expect(group.name).toBe('Indiranagar Flat 402');
    expect(group.inviteCode).toMatch(/^[A-Z0-9]{6}$/);
    expect(group.members).toHaveLength(1);
    expect(group.members[0]._id).toBe(aarav._id);

    const listRes = await aaravAgent.get('/api/groups');
    expect(listRes.status).toBe(200);
    expect(listRes.body.data.groups).toHaveLength(1);
    expect(listRes.body.data.groups[0]._id).toBe(group._id);
  });

  it('allows another user to join via invite code (case-insensitive) and view group details', async () => {
    const { agent: aaravAgent } = await createAuthenticatedAgent(aaravData);
    const { agent: priyaAgent, user: priya } = await createAuthenticatedAgent(priyaData);

    const createRes = await aaravAgent.post('/api/groups').send({
      name: 'Goa Trip 2026',
    });
    const { inviteCode, _id: groupId } = createRes.body.data.group;

    const joinRes = await priyaAgent.post('/api/groups/join').send({
      inviteCode: inviteCode.toLowerCase(),
    });

    expect(joinRes.status).toBe(200);
    expect(joinRes.body.success).toBe(true);
    expect(joinRes.body.data.group.members).toHaveLength(2);
    expect(joinRes.body.data.group.members.some((m) => m._id === priya._id)).toBe(true);

    const detailRes = await priyaAgent.get(`/api/groups/${groupId}`);
    expect(detailRes.status).toBe(200);
    expect(detailRes.body.data.group.name).toBe('Goa Trip 2026');
    expect(detailRes.body.data.group.members).toHaveLength(2);
  });

  it('returns 404 for a bad invite code', async () => {
    const { agent: priyaAgent } = await createAuthenticatedAgent(priyaData);

    const res = await priyaAgent.post('/api/groups/join').send({
      inviteCode: 'BAD999',
    });

    expect(res.status).toBe(404);
    expect(res.body.success).toBe(false);
    expect(res.body.message).toMatch(/no group found/i);
  });

  it('returns 409 if a user tries to join a group they are already in', async () => {
    const { agent: aaravAgent } = await createAuthenticatedAgent(aaravData);

    const createRes = await aaravAgent.post('/api/groups').send({ name: 'PG Room 12' });
    const { inviteCode } = createRes.body.data.group;

    const res = await aaravAgent.post('/api/groups/join').send({ inviteCode });
    expect(res.status).toBe(409);
    expect(res.body.success).toBe(false);
    expect(res.body.message).toMatch(/already a member/i);
  });

  it('blocks non-members from accessing group details with 403', async () => {
    const { agent: aaravAgent } = await createAuthenticatedAgent(aaravData);
    const { agent: rohanAgent } = await createAuthenticatedAgent(rohanData);

    const createRes = await aaravAgent.post('/api/groups').send({ name: 'Private Flat' });
    const { _id: groupId } = createRes.body.data.group;

    const res = await rohanAgent.get(`/api/groups/${groupId}`);
    expect(res.status).toBe(403);
    expect(res.body.success).toBe(false);
    expect(res.body.message).toMatch(/do not have access/i);
  });

  it('returns 400 for an invalid group ID format', async () => {
    const { agent: aaravAgent } = await createAuthenticatedAgent(aaravData);

    const res = await aaravAgent.get('/api/groups/not-a-valid-id');
    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
  });

  it('computes aggregated myNetPaise in GET /api/groups after expenses and settlements', async () => {
    const { agent: aaravAgent, user: aarav } = await createAuthenticatedAgent(aaravData);
    const { agent: priyaAgent, user: priya } = await createAuthenticatedAgent(priyaData);

    const createRes = await aaravAgent.post('/api/groups').send({ name: 'Flat 101' });
    const group = createRes.body.data.group;
    await priyaAgent.post('/api/groups/join').send({ inviteCode: group.inviteCode });

    await aaravAgent.post(`/api/groups/${group._id}/expenses`).send({
      title: 'Wifi',
      amount: 10000,
      paidBy: aarav._id,
      category: 'Wifi',
      splitType: 'equal',
    });

    await priyaAgent.post(`/api/groups/${group._id}/settlements`).send({
      from: priya._id,
      to: aarav._id,
      amount: 2000,
    });

    const aaravList = await aaravAgent.get('/api/groups');
    expect(aaravList.status).toBe(200);
    expect(aaravList.body.data.groups[0].myNetPaise).toBe(3000);

    const priyaList = await priyaAgent.get('/api/groups');
    expect(priyaList.status).toBe(200);
    expect(priyaList.body.data.groups[0].myNetPaise).toBe(-3000);
  });
});
