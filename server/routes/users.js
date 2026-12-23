import { Router } from 'express';
import { query, getPool } from '../db.js';
import { requireAuth, requireRole } from '../auth.js';
import { resetDemoData } from '../seed.js';

const router = Router();
router.use(requireAuth);

// Admins and managers see the whole team (to assign tasks). Members only see themselves.
router.get('/', async (req, res) => {
  if (req.user.role === 'member') {
    const { rows } = await query('SELECT id, name, email, role FROM users WHERE id = $1', [req.user.id]);
    return res.json({ users: rows });
  }
  const { rows } = await query(
    `SELECT u.id, u.name, u.email, u.role, u.is_demo, COUNT(t.id)::int AS open_tasks
     FROM users u
     LEFT JOIN tasks t ON t.assignee_id = u.id AND t.status <> 'done'
     GROUP BY u.id, u.name, u.email, u.role, u.is_demo
     ORDER BY u.id`,
  );
  res.json({ users: rows.map((u) => ({ id: u.id, name: u.name, email: u.email, role: u.role, isDemo: u.is_demo, openTasks: u.open_tasks })) });
});

router.patch('/:id/role', requireRole('admin'), async (req, res) => {
  const role = req.body?.role;
  if (!['admin', 'manager', 'member'].includes(role)) return res.status(400).json({ error: 'Unknown role.' });
  const { rows } = await query('SELECT id, is_demo FROM users WHERE id = $1', [Number(req.params.id)]);
  if (!rows[0]) return res.status(404).json({ error: 'User not found.' });
  if (rows[0].is_demo) return res.status(403).json({ error: 'Demo accounts keep their roles so everyone can try them.' });
  await query('UPDATE users SET role = $1 WHERE id = $2', [role, rows[0].id]);
  res.json({ ok: true });
});

router.post('/reset-demo', requireRole('admin'), async (_req, res) => {
  await resetDemoData(await getPool());
  res.json({ ok: true });
});

export default router;
