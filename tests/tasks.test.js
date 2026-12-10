import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { beforeEach, describe, it } from 'node:test';
import request from 'supertest';
import app from '../src/app.js';
import { tasksStore } from '../src/store/tasksStore.js';
import { usersStore } from '../src/store/usersStore.js';
import { hashPassword } from '../src/utils/password.js';

async function registerAndGetToken(email, name = 'Test User') {
  const res = await request(app)
    .post('/auth/register')
    .send({ name, email, password: 'Password123!' })
    .expect(201);
  return { token: res.body.data.token, user: res.body.data.user };
}

async function createAdminAndGetToken() {
  usersStore.create({
    id: randomUUID(),
    name: 'Admin',
    email: 'admin@example.com',
    role: 'admin',
    passwordHash: await hashPassword('AdminPass123!'),
    createdAt: new Date().toISOString(),
  });
  const res = await request(app)
    .post('/auth/login')
    .send({ email: 'admin@example.com', password: 'AdminPass123!' })
    .expect(200);
  return res.body.data.token;
}

describe('Tasks API', () => {
  beforeEach(() => {
    tasksStore.clear();
    usersStore.clear();
  });

  it('performs full CRUD lifecycle on /tasks', async () => {
    const { token, user } = await registerAndGetToken('alice@example.com', 'Alice');

    const created = await request(app)
      .post('/tasks')
      .set('Authorization', `Bearer ${token}`)
      .send({ title: 'Build API', description: 'Implement core CRUD routes', priority: 'high' })
      .expect(201);

    const taskId = created.body.data.id;
    assert.equal(created.headers.location, `/tasks/${taskId}`);
    assert.equal(created.body.data.ownerId, user.id);
    assert.equal(created.body.data.completed, false);

    const fetched = await request(app).get(`/tasks/${taskId}`).expect(200);
    assert.equal(fetched.body.data.title, 'Build API');

    const updated = await request(app)
      .put(`/tasks/${taskId}`)
      .set('Authorization', `Bearer ${token}`)
      .send({
        title: 'Build REST API',
        description: 'Implemented and verified',
        completed: true,
        priority: 'low',
      })
      .expect(200);
    assert.equal(updated.body.data.title, 'Build REST API');
    assert.equal(updated.body.data.completed, true);
    assert.equal(updated.body.data.priority, 'low');

    await request(app).delete(`/tasks/${taskId}`).set('Authorization', `Bearer ${token}`).expect(200);
    await request(app).get(`/tasks/${taskId}`).expect(404);
  });

  it('validates payloads, params, malformed JSON, and unknown routes', async () => {
    const { token } = await registerAndGetToken('val@example.com');

    const missingFields = await request(app)
      .post('/tasks')
      .set('Authorization', `Bearer ${token}`)
      .send({ title: '   ' })
      .expect(400);
    assert.equal(missingFields.body.error.code, 'VALIDATION_ERROR');
    assert.ok(Array.isArray(missingFields.body.error.details));

    const unknownField = await request(app)
      .post('/tasks')
      .set('Authorization', `Bearer ${token}`)
      .send({ title: 'Valid', description: 'Valid', extraField: true })
      .expect(400);
    assert.equal(unknownField.body.error.code, 'VALIDATION_ERROR');

    await request(app).get('/tasks/not-a-uuid').expect(400);
    await request(app).get(`/tasks/${randomUUID()}`).expect(404);

    const badJson = await request(app)
      .post('/tasks')
      .set('Authorization', `Bearer ${token}`)
      .set('Content-Type', 'application/json')
      .send('{"title": "broken"')
      .expect(400);
    assert.equal(badJson.body.error.code, 'INVALID_JSON');

    await request(app).get('/unknown-route').expect(404);
  });

  it('enforces authentication (401) and ownership/admin authorization (403)', async () => {
    const alice = await registerAndGetToken('alice@example.com', 'Alice');
    const bob = await registerAndGetToken('bob@example.com', 'Bob');
    const adminToken = await createAdminAndGetToken();

    await request(app).post('/tasks').send({ title: 'No auth', description: 'Blocked' }).expect(401);

    const created = await request(app)
      .post('/tasks')
      .set('Authorization', `Bearer ${alice.token}`)
      .send({ title: 'Alice task', description: 'Owned by Alice' })
      .expect(201);
    const taskId = created.body.data.id;

    await request(app)
      .put(`/tasks/${taskId}`)
      .set('Authorization', `Bearer ${bob.token}`)
      .send({ title: 'Hijack', description: 'Not allowed' })
      .expect(403);

    await request(app)
      .delete(`/tasks/${taskId}`)
      .set('Authorization', `Bearer ${bob.token}`)
      .expect(403);

    await request(app)
      .put(`/tasks/${taskId}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ title: 'Admin override', description: 'Allowed for admin', completed: true })
      .expect(200);

    await request(app)
      .delete(`/tasks/${taskId}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(200);
  });

  it('supports filtering, semantic priority sorting, search, and pagination', async () => {
    const { token } = await registerAndGetToken('query@example.com');
    const fixtures = [
      { title: 'Alpha API', description: 'Express setup', priority: 'low', completed: false },
      { title: 'Beta Auth', description: 'JWT tokens', priority: 'high', completed: true },
      { title: 'Gamma Docs', description: 'OpenAPI spec', priority: 'medium', completed: false },
      { title: 'Delta API', description: 'Rate limiter', priority: 'high', completed: false },
    ];

    for (const item of fixtures) {
      await request(app).post('/tasks').set('Authorization', `Bearer ${token}`).send(item).expect(201);
    }

    const byPriority = await request(app)
      .get('/tasks?sortBy=priority&order=desc')
      .expect(200);
    assert.deepEqual(
      byPriority.body.data.map((t) => t.priority),
      ['high', 'high', 'medium', 'low'],
    );

    const filtered = await request(app)
      .get('/tasks?completed=false&priority=high,low&search=api&sortBy=title&order=asc')
      .expect(200);
    assert.deepEqual(
      filtered.body.data.map((t) => t.title),
      ['Alpha API', 'Delta API'],
    );

    const page1 = await request(app).get('/tasks?sortBy=title&order=asc&page=1&limit=2').expect(200);
    assert.equal(page1.body.data.length, 2);
    assert.deepEqual(page1.body.meta, {
      totalItems: 4,
      totalPages: 2,
      currentPage: 1,
      limit: 2,
      hasNextPage: true,
      hasPrevPage: false,
    });

    const page2 = await request(app).get('/tasks?sortBy=title&order=asc&page=2&limit=2').expect(200);
    assert.equal(page2.body.data.length, 2);
    assert.equal(page2.body.meta.hasNextPage, false);
    assert.equal(page2.body.meta.hasPrevPage, true);

    await request(app).get('/tasks?page=0').expect(400);
    await request(app).get('/tasks?limit=500').expect(400);
    await request(app).get('/tasks?sortBy=ownerId').expect(400);
  });

  it('serves health check and propagates X-Request-Id', async () => {
    const res = await request(app).get('/health').set('X-Request-Id', 'req-123').expect(200);
    assert.equal(res.body.status, 'ok');
    assert.equal(res.headers['x-request-id'], 'req-123');
  });
});
