# CloudTask Manager

A full-stack task management app with JWT sign-in and role-based access control.
React on the front, a Node.js + Express REST API on the back, and PostgreSQL for data.

**Live demo:** https://cloudtask-manager.vercel.app
Sign in with one of the demo accounts on the login screen (password `demo1234`):

| Role | Email | What it can do |
|---|---|---|
| Admin | admin@cloudtask.dev | Everything, plus change team roles and reset demo data |
| Manager | manager@cloudtask.dev | See every task, create tasks and assign them to anyone |
| Member | member@cloudtask.dev | See and update only the tasks assigned to them or created by them |

## Features

- **Kanban board**: To do, In progress, Done. Drag cards between columns or use the move buttons.
- **JWT authentication**: passwords hashed with bcrypt, 8-hour signed tokens sent as `Authorization: Bearer`.
- **Role-based access control** enforced on the API, not just hidden in the UI:
  members cannot see other people's tasks or reassign work; only admins can change roles.
- **Search and filters**: by text and by assignee.
- **PostgreSQL schema with indexes** on `assignee_id`, `status` and `created_at` for the board queries.
- **Integration tests** for auth, CRUD and every role rule (`npm test`).
- **Docker Compose** for a one-command local stack (PostgreSQL + API).
- **GitHub Actions CI** runs the tests and the production build on every push.

## Tech stack

| Layer | Tools |
|---|---|
| Frontend | React 19, Vite |
| Backend | Node.js, Express 5, JSON Web Tokens, bcrypt |
| Database | PostgreSQL (pg); in-memory PostgreSQL (pg-mem) for tests and zero-setup demo |
| DevOps | Docker, Docker Compose, GitHub Actions, Vercel (web app + serverless API) |

## Project structure

```
api/index.js          Vercel serverless entry: serves the Express app at /api/*
server/app.js         Express app: routes, JSON parsing, error handling
server/auth.js        JWT signing, requireAuth and requireRole middleware
server/routes/        auth, tasks, users (team) routes
server/schema.js      Tables, constraints and indexes
server/seed.js        Demo accounts and tasks
src/                  React app (login, board, task form, team view)
tests/api.test.js     API integration tests
scripts/loadtest.js   500-connection load test with autocannon
```

## API

| Method | Path | Who | Purpose |
|---|---|---|---|
| POST | `/api/auth/register` | anyone | Create a member account |
| POST | `/api/auth/login` | anyone | Get a JWT |
| GET | `/api/auth/me` | signed in | Current user |
| GET | `/api/tasks?q=&status=&assignee=` | signed in | List tasks (members: own only) |
| POST | `/api/tasks` | signed in | Create a task (members: assigned to self) |
| PATCH | `/api/tasks/:id` | signed in | Update a task (only managers/admins reassign) |
| DELETE | `/api/tasks/:id` | creator, manager, admin | Delete a task |
| GET | `/api/users` | signed in | Team list (members: self only) |
| PATCH | `/api/users/:id/role` | admin | Change a user's role |
| POST | `/api/users/reset-demo` | admin | Restore demo data |

## Run it locally

```bash
npm install
npm run dev          # API on :4000 (in-memory PostgreSQL) + web app on :5173
```

With a real PostgreSQL database:

```bash
docker compose up --build    # PostgreSQL + API on :4000
npx vite                     # web app on :5173, proxies /api to :4000
```

Tests and load test:

```bash
npm test
npm run server & npm run loadtest
```

## Deploy

The repo deploys to Vercel as-is: Vite builds the web app, and `api/index.js` runs the Express API as a serverless function.
Set these environment variables in Vercel:

- `DATABASE_URL`: a PostgreSQL connection string (for example Neon). Without it the API runs on an in-memory demo database that resets when the function restarts.
- `JWT_SECRET` (optional): a long random string. If unset, the signing secret is derived from `DATABASE_URL`.

---

Built by [Yash Deshpande](https://yash-deshpande-portfolio.vercel.app).
