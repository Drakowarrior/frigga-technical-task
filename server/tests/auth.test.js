import request from 'supertest';
import app from '../src/app.js';
import { AUTH_COOKIE_NAME } from '../src/middleware/auth.js';
import { clearTestDB, closeTestDB, connectTestDB } from './helpers/db.js';

describe('Auth API (/api/auth)', () => {
  beforeAll(async () => {
    await connectTestDB();
  });

  afterEach(async () => {
    await clearTestDB();
  });

  afterAll(async () => {
    await closeTestDB();
  });

  const validUser = {
    name: 'Aarav Sharma',
    email: 'aarav@khatamate.in',
    password: 'Password123!',
  };

  describe('POST /api/auth/register', () => {
    it('registers a new user, sets httpOnly cookie, and omits passwordHash', async () => {
      const res = await request(app).post('/api/auth/register').send(validUser);

      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);
      expect(res.body.data.user).toMatchObject({
        name: 'Aarav Sharma',
        email: 'aarav@khatamate.in',
      });
      expect(res.body.data.user.passwordHash).toBeUndefined();

      const cookies = res.headers['set-cookie'];
      expect(cookies).toBeDefined();
      expect(
        cookies.some((c) => c.startsWith(`${AUTH_COOKIE_NAME}=`) && c.includes('HttpOnly'))
      ).toBe(true);
    });

    it('rejects duplicate email with 409', async () => {
      await request(app).post('/api/auth/register').send(validUser);

      const res = await request(app).post('/api/auth/register').send({
        name: 'Another Aarav',
        email: 'AARAV@khatamate.in',
        password: 'Password123!',
      });

      expect(res.status).toBe(409);
      expect(res.body.success).toBe(false);
      expect(res.body.message).toMatch(/already exists/i);
    });

    it('rejects invalid input with 400 and field errors', async () => {
      const res = await request(app).post('/api/auth/register').send({
        name: 'A',
        email: 'not-an-email',
        password: '123',
      });

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
      expect(res.body.message).toBe('Validation failed');
      expect(Array.isArray(res.body.errors)).toBe(true);
      expect(res.body.errors.length).toBeGreaterThanOrEqual(3);
    });
  });

  describe('POST /api/auth/login', () => {
    beforeEach(async () => {
      await request(app).post('/api/auth/register').send(validUser);
    });

    it('logs in with valid credentials and sets httpOnly cookie', async () => {
      const res = await request(app).post('/api/auth/login').send({
        email: validUser.email,
        password: validUser.password,
      });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.user.email).toBe(validUser.email);
      expect(res.body.data.user.passwordHash).toBeUndefined();

      const cookies = res.headers['set-cookie'];
      expect(
        cookies.some((c) => c.startsWith(`${AUTH_COOKIE_NAME}=`) && c.includes('HttpOnly'))
      ).toBe(true);
    });

    it('rejects wrong password with 401', async () => {
      const res = await request(app).post('/api/auth/login').send({
        email: validUser.email,
        password: 'WrongPassword!',
      });

      expect(res.status).toBe(401);
      expect(res.body.success).toBe(false);
      expect(res.body.message).toMatch(/invalid email or password/i);
    });

    it('rejects unknown email with 401', async () => {
      const res = await request(app).post('/api/auth/login').send({
        email: 'nobody@khatamate.in',
        password: validUser.password,
      });

      expect(res.status).toBe(401);
      expect(res.body.success).toBe(false);
    });
  });

  describe('GET /api/auth/me & POST /api/auth/logout', () => {
    it('returns current user when authenticated and clears cookie on logout', async () => {
      const agent = request.agent(app);
      await agent.post('/api/auth/register').send(validUser);

      const meRes = await agent.get('/api/auth/me');
      expect(meRes.status).toBe(200);
      expect(meRes.body.success).toBe(true);
      expect(meRes.body.data.user.email).toBe(validUser.email);

      const logoutRes = await agent.post('/api/auth/logout');
      expect(logoutRes.status).toBe(200);
      expect(logoutRes.body.success).toBe(true);

      const afterLogoutMe = await agent.get('/api/auth/me');
      expect(afterLogoutMe.status).toBe(401);
      expect(afterLogoutMe.body.success).toBe(false);
    });

    it('returns 401 on GET /api/auth/me without cookie', async () => {
      const res = await request(app).get('/api/auth/me');
      expect(res.status).toBe(401);
      expect(res.body.success).toBe(false);
    });
  });
});
