import assert from 'node:assert/strict';
import { beforeEach, describe, it } from 'node:test';
import request from 'supertest';
import app from '../src/app.js';
import { tasksStore } from '../src/store/tasksStore.js';
import { usersStore } from '../src/store/usersStore.js';

describe('Auth API', () => {
  beforeEach(() => {
    tasksStore.clear();
    usersStore.clear();
  });

  it('registers a user, returns JWT, and hides passwordHash', async () => {
    const res = await request(app).post('/auth/register').send({
      name: 'Preet Jain',
      email: 'preet@example.com',
      password: 'Password123!',
    });

    assert.equal(res.status, 201);
    assert.equal(res.body.data.user.email, 'preet@example.com');
    assert.equal(res.body.data.user.role, 'user');
    assert.equal(res.body.data.user.passwordHash, undefined);
    assert.ok(res.body.data.token);
  });

  it('rejects duplicate email registration with 409', async () => {
    const payload = { name: 'Preet', email: 'dup@example.com', password: 'Password123!' };
    await request(app).post('/auth/register').send(payload).expect(201);

    const res = await request(app).post('/auth/register').send(payload);
    assert.equal(res.status, 409);
    assert.equal(res.body.error.code, 'EMAIL_TAKEN');
  });

  it('logs in with valid credentials and rejects wrong password', async () => {
    await request(app)
      .post('/auth/register')
      .send({ name: 'Preet', email: 'login@example.com', password: 'Password123!' })
      .expect(201);

    const ok = await request(app)
      .post('/auth/login')
      .send({ email: 'login@example.com', password: 'Password123!' });
    assert.equal(ok.status, 200);
    assert.ok(ok.body.data.token);

    const bad = await request(app)
      .post('/auth/login')
      .send({ email: 'login@example.com', password: 'WrongPassword!' });
    assert.equal(bad.status, 401);
    assert.equal(bad.body.error.code, 'INVALID_CREDENTIALS');
  });

  it('returns current profile on /auth/me and rejects invalid tokens', async () => {
    const reg = await request(app)
      .post('/auth/register')
      .send({ name: 'Preet', email: 'me@example.com', password: 'Password123!' });

    const me = await request(app)
      .get('/auth/me')
      .set('Authorization', `Bearer ${reg.body.data.token}`);
    assert.equal(me.status, 200);
    assert.equal(me.body.data.email, 'me@example.com');

    await request(app).get('/auth/me').expect(401);
    await request(app).get('/auth/me').set('Authorization', 'Bearer invalid.jwt.token').expect(401);
  });
});
