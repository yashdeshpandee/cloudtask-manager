import bcrypt from 'bcryptjs';

export const DEMO_PASSWORD = 'demo1234';

export const DEMO_USERS = [
  { name: 'Asha Admin', email: 'admin@cloudtask.dev', role: 'admin' },
  { name: 'Mihir Manager', email: 'manager@cloudtask.dev', role: 'manager' },
  { name: 'Riya Member', email: 'member@cloudtask.dev', role: 'member' },
  { name: 'Kabir Member', email: 'kabir@cloudtask.dev', role: 'member' },
];

function daysFromNow(n) {
  const d = new Date();
  d.setDate(d.getDate() + n);
  return d.toISOString().slice(0, 10);
}

const DEMO_TASKS = [
  { title: 'Set up CI pipeline', description: 'Run lint, tests and build on every pull request.', status: 'done', priority: 'high', due: -3, assignee: 'manager@cloudtask.dev' },
  { title: 'Design tasks table indexes', description: 'Index assignee, status and created_at for the board queries.', status: 'done', priority: 'medium', due: -1, assignee: 'member@cloudtask.dev' },
  { title: 'Add JWT refresh flow', description: 'Short-lived access tokens with a silent refresh.', status: 'in_progress', priority: 'high', due: 2, assignee: 'member@cloudtask.dev' },
  { title: 'Write API integration tests', description: 'Cover auth, task CRUD and role checks.', status: 'in_progress', priority: 'medium', due: 4, assignee: 'kabir@cloudtask.dev' },
  { title: 'Role-based menu for managers', description: 'Managers can assign tasks to anyone on the team.', status: 'todo', priority: 'medium', due: 6, assignee: 'manager@cloudtask.dev' },
  { title: 'Load test with 500 virtual users', description: 'Find the slowest endpoint before launch.', status: 'todo', priority: 'high', due: 7, assignee: 'kabir@cloudtask.dev' },
  { title: 'Polish empty states', description: 'Friendly messages when a column has no tasks.', status: 'todo', priority: 'low', due: 10, assignee: 'member@cloudtask.dev' },
  { title: 'Docker Compose for local setup', description: 'One command to run the API, web app and Postgres.', status: 'done', priority: 'medium', due: -5, assignee: 'kabir@cloudtask.dev' },
];

export async function seed(pool) {
  const hash = await bcrypt.hash(DEMO_PASSWORD, 10);
  for (const u of DEMO_USERS) {
    await pool.query(
      `INSERT INTO users (name, email, password_hash, role, is_demo)
       VALUES ($1, $2, $3, $4, TRUE)
       ON CONFLICT (email) DO NOTHING`,
      [u.name, u.email, hash, u.role],
    );
  }
  const { rows } = await pool.query('SELECT COUNT(*)::int AS n FROM tasks');
  if (rows[0].n === 0) await seedTasks(pool);
}

export async function seedTasks(pool) {
  const { rows: users } = await pool.query('SELECT id, email FROM users WHERE is_demo = TRUE');
  const idByEmail = Object.fromEntries(users.map((u) => [u.email, u.id]));
  const creator = idByEmail['manager@cloudtask.dev'];
  for (const t of DEMO_TASKS) {
    await pool.query(
      `INSERT INTO tasks (title, description, status, priority, due_date, assignee_id, created_by)
       VALUES ($1, $2, $3, $4, $5, $6, $7)`,
      [t.title, t.description, t.status, t.priority, daysFromNow(t.due), idByEmail[t.assignee] ?? null, creator],
    );
  }
}

export async function resetDemoData(pool) {
  await pool.query('DELETE FROM tasks');
  await pool.query('DELETE FROM users WHERE is_demo = FALSE');
  await seedTasks(pool);
}
