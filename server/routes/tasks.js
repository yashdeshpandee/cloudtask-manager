import { Router } from 'express';
import { query } from '../db.js';
import { requireAuth } from '../auth.js';

const router = Router();
router.use(requireAuth);

const STATUSES = ['todo', 'in_progress', 'done'];
const PRIORITIES = ['low', 'medium', 'high'];
const canManage = (user) => user.role === 'admin' || user.role === 'manager';

const SELECT = `
  SELECT t.*, a.name AS assignee_name, c.name AS created_by_name
  FROM tasks t
  LEFT JOIN users a ON a.id = t.assignee_id
  LEFT JOIN users c ON c.id = t.created_by`;

function normalize(row) {
  return {
    id: row.id,
    title: row.title,
    description: row.description,
    status: row.status,
    priority: row.priority,
    dueDate: row.due_date ? new Date(row.due_date).toISOString().slice(0, 10) : null,
    assignee: row.assignee_id ? { id: row.assignee_id, name: row.assignee_name } : null,
    createdBy: row.created_by ? { id: row.created_by, name: row.created_by_name } : null,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

async function findTask(id) {
  const { rows } = await query(`${SELECT} WHERE t.id = $1`, [id]);
  return rows[0];
}

// Members only see tasks assigned to them or created by them.
function canSee(user, row) {
  return canManage(user) || row.assignee_id === user.id || row.created_by === user.id;
}

router.get('/', async (req, res) => {
  const where = [];
  const params = [];
  if (!canManage(req.user)) {
    params.push(req.user.id);
    where.push(`(t.assignee_id = $${params.length} OR t.created_by = $${params.length})`);
  }
  if (STATUSES.includes(req.query.status)) {
    params.push(req.query.status);
    where.push(`t.status = $${params.length}`);
  }
  if (req.query.assignee && /^\d+$/.test(req.query.assignee)) {
    params.push(Number(req.query.assignee));
    where.push(`t.assignee_id = $${params.length}`);
  }
  if (req.query.q) {
    params.push(`%${String(req.query.q).toLowerCase()}%`);
    where.push(`(LOWER(t.title) LIKE $${params.length} OR LOWER(t.description) LIKE $${params.length})`);
  }
  const sql = `${SELECT} ${where.length ? 'WHERE ' + where.join(' AND ') : ''} ORDER BY t.created_at DESC, t.id DESC`;
  const { rows } = await query(sql, params);
  res.json({ tasks: rows.map(normalize) });
});

function validate(body, { partial }) {
  const out = {};
  if (!partial || body.title !== undefined) {
    const title = String(body.title || '').trim();
    if (!title) return { error: 'Give the task a title.' };
    if (title.length > 120) return { error: 'Keep the title under 120 characters.' };
    out.title = title;
  }
  if (body.description !== undefined) out.description = String(body.description).slice(0, 2000);
  if (body.status !== undefined) {
    if (!STATUSES.includes(body.status)) return { error: 'Unknown status.' };
    out.status = body.status;
  }
  if (body.priority !== undefined) {
    if (!PRIORITIES.includes(body.priority)) return { error: 'Unknown priority.' };
    out.priority = body.priority;
  }
  if (body.dueDate !== undefined) {
    if (body.dueDate && !/^\d{4}-\d{2}-\d{2}$/.test(body.dueDate)) return { error: 'Use a valid due date.' };
    out.due_date = body.dueDate || null;
  }
  if (body.assigneeId !== undefined) {
    out.assignee_id = body.assigneeId === null || body.assigneeId === '' ? null : Number(body.assigneeId);
  }
  return { data: out };
}

router.post('/', async (req, res) => {
  const { error, data } = validate(req.body || {}, { partial: false });
  if (error) return res.status(400).json({ error });

  // Members can only create tasks for themselves.
  if (!canManage(req.user)) data.assignee_id = req.user.id;
  if (data.assignee_id) {
    const u = await query('SELECT id FROM users WHERE id = $1', [data.assignee_id]);
    if (!u.rows.length) return res.status(400).json({ error: 'That assignee does not exist.' });
  }

  const { rows } = await query(
    `INSERT INTO tasks (title, description, status, priority, due_date, assignee_id, created_by)
     VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING id`,
    [data.title, data.description ?? '', data.status ?? 'todo', data.priority ?? 'medium', data.due_date ?? null, data.assignee_id ?? null, req.user.id],
  );
  res.status(201).json({ task: normalize(await findTask(rows[0].id)) });
});

router.patch('/:id', async (req, res) => {
  const row = await findTask(Number(req.params.id));
  if (!row || !canSee(req.user, row)) return res.status(404).json({ error: 'Task not found.' });

  const { error, data } = validate(req.body || {}, { partial: true });
  if (error) return res.status(400).json({ error });
  if (!canManage(req.user) && 'assignee_id' in data && data.assignee_id !== req.user.id) {
    return res.status(403).json({ error: 'Only managers and admins can reassign tasks.' });
  }

  const fields = Object.keys(data);
  if (!fields.length) return res.json({ task: normalize(row) });
  const sets = fields.map((f, i) => `${f} = $${i + 1}`);
  sets.push('updated_at = NOW()');
  await query(`UPDATE tasks SET ${sets.join(', ')} WHERE id = $${fields.length + 1}`, [...fields.map((f) => data[f]), row.id]);
  res.json({ task: normalize(await findTask(row.id)) });
});

router.delete('/:id', async (req, res) => {
  const row = await findTask(Number(req.params.id));
  if (!row || !canSee(req.user, row)) return res.status(404).json({ error: 'Task not found.' });
  if (!canManage(req.user) && row.created_by !== req.user.id) {
    return res.status(403).json({ error: 'You can only delete tasks you created.' });
  }
  await query('DELETE FROM tasks WHERE id = $1', [row.id]);
  res.status(204).end();
});

export default router;
