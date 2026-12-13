const request = require('supertest');
const app = require('../src/app');

describe('Health & Auth API', () => {
  test('GET /api/health returns service status', async () => {
    const res = await request(app).get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('ok');
    expect(res.body.service).toBe('jobtrail-api');
  });

  test('POST /api/auth/register creates a user and returns JWT without password', async () => {
    const res = await request(app).post('/api/auth/register').send({
      name: 'Prathmesh',
      email: 'prathmesh@example.com',
      password: 'Password123',
    });

    expect(res.status).toBe(201);
    expect(res.body.token).toBeDefined();
    expect(res.body.user.email).toBe('prathmesh@example.com');
    expect(res.body.user.password).toBeUndefined();
  });

  test('POST /api/auth/register rejects duplicate email with 409', async () => {
    const payload = {
      name: 'User One',
      email: 'dup@example.com',
      password: 'Password123',
    };

    await request(app).post('/api/auth/register').send(payload);
    const res = await request(app).post('/api/auth/register').send(payload);

    expect(res.status).toBe(409);
    expect(res.body.message).toMatch(/already exists/i);
  });

  test('POST /api/auth/register validates input and returns field errors', async () => {
    const res = await request(app).post('/api/auth/register').send({
      name: 'A',
      email: 'not-an-email',
      password: '123',
    });

    expect(res.status).toBe(400);
    expect(res.body.message).toBe('Validation failed');
    expect(Array.isArray(res.body.errors)).toBe(true);
    expect(res.body.errors.length).toBeGreaterThanOrEqual(3);
  });

  test('POST /api/auth/login authenticates valid credentials and rejects wrong password', async () => {
    await request(app).post('/api/auth/register').send({
      name: 'Login User',
      email: 'login@example.com',
      password: 'CorrectPassword1',
    });

    const badLogin = await request(app).post('/api/auth/login').send({
      email: 'login@example.com',
      password: 'WrongPassword',
    });
    expect(badLogin.status).toBe(401);

    const goodLogin = await request(app).post('/api/auth/login').send({
      email: 'login@example.com',
      password: 'CorrectPassword1',
    });
    expect(goodLogin.status).toBe(200);
    expect(goodLogin.body.token).toBeDefined();
  });

  test('GET /api/auth/me requires a valid Bearer token', async () => {
    const unauth = await request(app).get('/api/auth/me');
    expect(unauth.status).toBe(401);

    const reg = await request(app).post('/api/auth/register').send({
      name: 'Me User',
      email: 'me@example.com',
      password: 'Password123',
    });

    const authed = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${reg.body.token}`);

    expect(authed.status).toBe(200);
    expect(authed.body.user.email).toBe('me@example.com');
  });
});
