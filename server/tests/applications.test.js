const request = require('supertest');
const mongoose = require('mongoose');
const app = require('../src/app');

async function createAuthenticatedUser(email, name = 'Test User') {
  const res = await request(app).post('/api/auth/register').send({
    name,
    email,
    password: 'Password123',
  });
  return { token: res.body.token, user: res.body.user };
}

describe('Applications CRUD, Filtering, Stats & Isolation API', () => {
  test('rejects unauthenticated requests to /api/applications', async () => {
    const res = await request(app).get('/api/applications');
    expect(res.status).toBe(401);
  });

  test('supports full create, read, update, and delete workflow', async () => {
    const { token } = await createAuthenticatedUser('crud@example.com');

    // Create
    const createRes = await request(app)
      .post('/api/applications')
      .set('Authorization', `Bearer ${token}`)
      .send({
        company: 'Frigga Cloud',
        role: 'Software Developer Intern',
        status: 'Applied',
        appliedDate: '2026-12-10',
        jobLink: 'https://friggacloud.com/careers',
        notes: 'Submitted MERN assessment',
      });

    expect(createRes.status).toBe(201);
    const appId = createRes.body.application._id;
    expect(createRes.body.application.company).toBe('Frigga Cloud');

    // Read single
    const getRes = await request(app)
      .get(`/api/applications/${appId}`)
      .set('Authorization', `Bearer ${token}`);
    expect(getRes.status).toBe(200);
    expect(getRes.body.application.role).toBe('Software Developer Intern');

    // Update
    const patchRes = await request(app)
      .patch(`/api/applications/${appId}`)
      .set('Authorization', `Bearer ${token}`)
      .send({ status: 'Interview', notes: 'Technical round scheduled' });
    expect(patchRes.status).toBe(200);
    expect(patchRes.body.application.status).toBe('Interview');

    // Delete
    const delRes = await request(app)
      .delete(`/api/applications/${appId}`)
      .set('Authorization', `Bearer ${token}`);
    expect(delRes.status).toBe(200);

    // Confirm deleted
    const afterDel = await request(app)
      .get(`/api/applications/${appId}`)
      .set('Authorization', `Bearer ${token}`);
    expect(afterDel.status).toBe(404);
  });

  test('validates payload fields and rejects unsafe URLs or invalid IDs', async () => {
    const { token } = await createAuthenticatedUser('val@example.com');

    const badPayload = await request(app)
      .post('/api/applications')
      .set('Authorization', `Bearer ${token}`)
      .send({
        company: '',
        role: 'Engineer',
        status: 'UnknownStatus',
        jobLink: 'javascript:alert(1)',
      });
    expect(badPayload.status).toBe(400);
    expect(badPayload.body.errors.length).toBeGreaterThanOrEqual(3);

    const badId = await request(app)
      .get('/api/applications/not-a-valid-id')
      .set('Authorization', `Bearer ${token}`);
    expect(badId.status).toBe(400);

    const missingId = new mongoose.Types.ObjectId().toString();
    const notFound = await request(app)
      .get(`/api/applications/${missingId}`)
      .set('Authorization', `Bearer ${token}`);
    expect(notFound.status).toBe(404);
  });

  test('filters by status and safely searches regex special characters', async () => {
    const { token } = await createAuthenticatedUser('filter@example.com');

    const seed = [
      { company: 'C++ Systems', role: 'Systems Intern', status: 'Interview' },
      { company: 'CloudCore', role: 'Backend Intern', status: 'Applied' },
      { company: 'Stripe', role: 'Full Stack Intern', status: 'Offer' },
    ];

    for (const item of seed) {
      await request(app)
        .post('/api/applications')
        .set('Authorization', `Bearer ${token}`)
        .send(item);
    }

    const byStatus = await request(app)
      .get('/api/applications?status=Offer')
      .set('Authorization', `Bearer ${token}`);
    expect(byStatus.status).toBe(200);
    expect(byStatus.body.total).toBe(1);
    expect(byStatus.body.applications[0].company).toBe('Stripe');

    const bySearch = await request(app)
      .get('/api/applications?search=C%2B%2B')
      .set('Authorization', `Bearer ${token}`);
    expect(bySearch.status).toBe(200);
    expect(bySearch.body.total).toBe(1);
    expect(bySearch.body.applications[0].company).toBe('C++ Systems');
  });

  test('computes accurate MongoDB aggregation stats per status', async () => {
    const { token } = await createAuthenticatedUser('stats@example.com');

    const entries = [
      { company: 'A', role: 'SWE', status: 'Applied' },
      { company: 'B', role: 'SWE', status: 'Applied' },
      { company: 'C', role: 'SWE', status: 'Interview' },
      { company: 'D', role: 'SWE', status: 'Offer' },
      { company: 'E', role: 'SWE', status: 'Rejected' },
    ];

    for (const entry of entries) {
      await request(app)
        .post('/api/applications')
        .set('Authorization', `Bearer ${token}`)
        .send(entry);
    }

    const statsRes = await request(app)
      .get('/api/applications/stats')
      .set('Authorization', `Bearer ${token}`);

    expect(statsRes.status).toBe(200);
    expect(statsRes.body.total).toBe(5);
    expect(statsRes.body.counts).toEqual({
      Applied: 2,
      Interview: 1,
      Offer: 1,
      Rejected: 1,
    });
    expect(statsRes.body.responseRate).toBe(60);
  });

  test('enforces strict owner scoping so User B cannot read, edit, or delete User A data', async () => {
    const userA = await createAuthenticatedUser('alice@example.com', 'Alice');
    const userB = await createAuthenticatedUser('bob@example.com', 'Bob');

    const created = await request(app)
      .post('/api/applications')
      .set('Authorization', `Bearer ${userA.token}`)
      .send({ company: 'Secret Corp', role: 'Backend Dev', status: 'Interview' });

    const aliceAppId = created.body.application._id;

    // User B cannot see Alice's record in list or stats
    const bobList = await request(app)
      .get('/api/applications')
      .set('Authorization', `Bearer ${userB.token}`);
    expect(bobList.body.total).toBe(0);

    const bobStats = await request(app)
      .get('/api/applications/stats')
      .set('Authorization', `Bearer ${userB.token}`);
    expect(bobStats.body.total).toBe(0);

    // User B cannot GET, PATCH, or DELETE Alice's record by ID
    const bobGet = await request(app)
      .get(`/api/applications/${aliceAppId}`)
      .set('Authorization', `Bearer ${userB.token}`);
    expect(bobGet.status).toBe(404);

    const bobPatch = await request(app)
      .patch(`/api/applications/${aliceAppId}`)
      .set('Authorization', `Bearer ${userB.token}`)
      .send({ status: 'Rejected' });
    expect(bobPatch.status).toBe(404);

    const bobDelete = await request(app)
      .delete(`/api/applications/${aliceAppId}`)
      .set('Authorization', `Bearer ${userB.token}`);
    expect(bobDelete.status).toBe(404);

    // Verify Alice's record is completely intact
    const aliceVerify = await request(app)
      .get(`/api/applications/${aliceAppId}`)
      .set('Authorization', `Bearer ${userA.token}`);
    expect(aliceVerify.status).toBe(200);
    expect(aliceVerify.body.application.status).toBe('Interview');
  });
});
