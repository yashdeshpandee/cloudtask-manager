// Integration tests for auth, task CRUD and role checks.
// Runs against the in-memory PostgreSQL (no DATABASE_URL needed).
import { test, before } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';

delete process.env.DATABASE_URL;
const { default: app } = await import('../server/app.js');

async function login(email) {
  const res = await request(app).post('/api/auth/login').send({ email, password: 'demo1234' });
  assert.equal(res.status, 200, res.text);
  return res.body.token;
}

let admin, manager, member;
before(async () => {
  admin = await login('admin@cloudtask.dev');
  manager = await login('manager@cloudtask.dev');
  member = await login('member@cloudtask.dev');
});

test('health check reports the database mode', async () => {
  const res = await request(app).get('/api/health');
  assert.equal(res.status, 200);
  assert.equal(res.body.ok, true);
});

test('wrong password is rejected', async () => {
  const res = await request(app).post('/api/auth/login').send({ email: 'admin@cloudtask.dev', password: 'nope' });
  assert.equal(res.status, 401);
});

test('task routes need a token', async () => {
  const res = await request(app).get('/api/tasks');
  assert.equal(res.status, 401);
});

test('managers see every task, members only their own', async () => {
  const all = await request(app).get('/api/tasks').set('Authorization', `Bearer ${manager}`);
  const mine = await request(app).get('/api/tasks').set('Authorization', `Bearer ${member}`);
  assert.equal(all.status, 200);
  assert.ok(all.body.tasks.length > mine.body.tasks.length);
  const me = await request(app).get('/api/auth/me').set('Authorization', `Bearer ${member}`);
  for (const t of mine.body.tasks) {
    assert.ok(t.assignee?.id === me.body.user.id || t.createdBy?.id === me.body.user.id);
  }
});

test('member creates a task that is assigned to themselves', async () => {
  const res = await request(app)
    .post('/api/tasks')
    .set('Authorization', `Bearer ${member}`)
    .send({ title: 'Write README', assigneeId: 1, priority: 'low' });
  assert.equal(res.status, 201);
  assert.equal(res.body.task.assignee.name, 'Riya Member');
});

test('member cannot reassign a task to someone else', async () => {
  const { body } = await request(app).get('/api/tasks').set('Authorization', `Bearer ${member}`);
  const res = await request(app)
    .patch(`/api/tasks/${body.tasks[0].id}`)
    .set('Authorization', `Bearer ${member}`)
    .send({ assigneeId: 1 });
  assert.equal(res.status, 403);
});

test('manager moves a task across the board', async () => {
  const created = await request(app)
    .post('/api/tasks')
    .set('Authorization', `Bearer ${manager}`)
    .send({ title: 'Ship v1', priority: 'high' });
  const res = await request(app)
    .patch(`/api/tasks/${created.body.task.id}`)
    .set('Authorization', `Bearer ${manager}`)
    .send({ status: 'done' });
  assert.equal(res.status, 200);
  assert.equal(res.body.task.status, 'done');
});

test('only admins can change roles', async () => {
  const reg = await request(app).post('/api/auth/register').send({ name: 'New Person', email: 'new@example.com', password: 'password123' });
  assert.equal(reg.status, 201);
  assert.equal(reg.body.user.role, 'member');
  const asManager = await request(app)
    .patch(`/api/users/${reg.body.user.id}/role`)
    .set('Authorization', `Bearer ${manager}`)
    .send({ role: 'manager' });
  assert.equal(asManager.status, 403);
  const asAdmin = await request(app)
    .patch(`/api/users/${reg.body.user.id}/role`)
    .set('Authorization', `Bearer ${admin}`)
    .send({ role: 'manager' });
  assert.equal(asAdmin.status, 200);
});

test('search filters by title', async () => {
  const res = await request(app).get('/api/tasks?q=docker').set('Authorization', `Bearer ${manager}`);
  assert.equal(res.status, 200);
  assert.ok(res.body.tasks.length >= 1);
  assert.ok(res.body.tasks.every((t) => /docker/i.test(t.title + t.description)));
});

test('managers list the team with open task counts; members only see themselves', async () => {
  const team = await request(app).get('/api/users').set('Authorization', `Bearer ${manager}`);
  assert.equal(team.status, 200, team.text);
  assert.ok(team.body.users.length >= 4);
  assert.ok(team.body.users.every((u) => typeof u.openTasks === 'number'));
  const self = await request(app).get('/api/users').set('Authorization', `Bearer ${member}`);
  assert.equal(self.body.users.length, 1);
});

test('admin can reset demo data', async () => {
  const res = await request(app).post('/api/users/reset-demo').set('Authorization', `Bearer ${admin}`);
  assert.equal(res.status, 200, res.text);
  const asMember = await request(app).post('/api/users/reset-demo').set('Authorization', `Bearer ${member}`);
  assert.equal(asMember.status, 403);
});
