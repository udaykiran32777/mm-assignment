const request = require('supertest');
const app = require('../src/app');
const db = require('../src/db/knex');

describe('Auth Endpoints', () => {
  beforeAll(async () => {
    await db.migrate.latest();
  });

  beforeEach(async () => {
    await db('comments').del();
    await db('issues').del();
    await db('project_members').del();
    await db('projects').del();
    await db('users').del();
  });

  afterAll(async () => {
    await db.destroy();
  });

  test('POST /api/auth/signup - creates a new user and returns JWT token', async () => {
    const res = await request(app)
      .post('/api/auth/signup')
      .send({
        name: 'Test User',
        email: 'test@example.com',
        password: 'password123'
      });

    expect(res.status).toBe(201);
    expect(res.body).toHaveProperty('access_token');
    expect(res.body.user).toHaveProperty('email', 'test@example.com');
    expect(res.body.user).not.toHaveProperty('password_hash');
  });

  test('POST /api/auth/signup - fails on duplicate email', async () => {
    await request(app)
      .post('/api/auth/signup')
      .send({
        name: 'Test User',
        email: 'test@example.com',
        password: 'password123'
      });

    const res = await request(app)
      .post('/api/auth/signup')
      .send({
        name: 'Test User 2',
        email: 'test@example.com',
        password: 'password123'
      });

    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('USER_EXISTS');
  });

  test('POST /api/auth/login - authenticates user with valid credentials', async () => {
    await request(app)
      .post('/api/auth/signup')
      .send({
        name: 'Test User',
        email: 'test@example.com',
        password: 'password123'
      });

    const res = await request(app)
      .post('/api/auth/login')
      .send({
        email: 'test@example.com',
        password: 'password123'
      });

    expect(res.status).toBe(200);
    expect(res.body).toHaveProperty('access_token');
    expect(res.body.user.email).toBe('test@example.com');
  });

  test('GET /api/me - returns profile when valid token provided', async () => {
    const signupRes = await request(app)
      .post('/api/auth/signup')
      .send({
        name: 'Test User',
        email: 'test@example.com',
        password: 'password123'
      });

    const token = signupRes.body.access_token;

    const meRes = await request(app)
      .get('/api/me')
      .set('Authorization', `Bearer ${token}`);

    expect(meRes.status).toBe(200);
    expect(meRes.body.user.email).toBe('test@example.com');
  });
});
